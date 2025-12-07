"use server";

import { db } from "@/db";
import { articles, user, categories } from "@/db/schema";
import * as schema from "@/db/schema";
import { hasPermissionAdmin } from "@/lib/auth";
import { auth } from "@/lib/auth";
import { desc, eq, and, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export type Article = typeof articles.$inferSelect & {
  author: {
    name: string;
    image: string | null;
  };
  categories: {
    category: typeof categories.$inferSelect;
  }[];
  seoKeywords: string[] | null;
};

export async function getArticles({
  page = 1,
  limit = 10,
  query,
  categoryId,
  status,
  workflowState,
}: {
  page?: number;
  limit?: number;
  query?: string;
  categoryId?: string;
  status?: string;
  workflowState?: string;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canListAll = await hasPermissionAdmin(
    session.user.id,
    "post",
    "list-all"
  );
  const canListOwn = await hasPermissionAdmin(
    session.user.id,
    "post",
    "list-own"
  );

  if (!canListAll && !canListOwn) {
    throw new Error("Forbidden");
  }

  const offset = (page - 1) * limit;

  const conditions = [];

  if (!canListAll) {
    conditions.push(eq(articles.authorId, session.user.id));
  }

  if (status) {
    conditions.push(eq(articles.status, status as any));
  }

  if (workflowState) {
    conditions.push(eq(articles.workflowState, workflowState as any));
  }

  // For category filtering, we need to check if the article has the category
  // This is a bit complex with Drizzle's query builder for filtering on relations
  // So we might need to fetch IDs first or use a raw query/whereExists if supported
  // For now, let's filter in memory or use a more complex where clause if possible.
  // A better approach for Drizzle query builder is to filter on the relation if supported,
  // or use `db.select()...` with joins.
  // Given the current setup using `db.query`, filtering by relation is tricky.
  // Let's switch to `db.select` for more control if categoryId is present.

  let data: any[] = [];
  let total;

  if (categoryId) {
    // Use select with join for category filtering
    const baseQuery = db
      .select({
        article: articles,
        author: {
          name: user.name,
          image: user.image,
        },
      })
      .from(articles)
      .leftJoin(user, eq(articles.authorId, user.id))
      .innerJoin(
        schema.articleCategories,
        eq(articles.id, schema.articleCategories.articleId)
      )
      .where(
        and(...conditions, eq(schema.articleCategories.categoryId, categoryId))
      )
      .orderBy(desc(articles.createdAt))
      .limit(limit)
      .offset(offset);

    const results = await baseQuery;

    // We need to fetch categories for these articles separately or aggregate them
    // For simplicity in this list view, we might not show all categories or fetch them efficiently
    // Let's fetch the full article objects with relations using the IDs we found
    const articleIds = results.map((r) => r.article.id);

    if (articleIds.length > 0) {
      data = await db.query.articles.findMany({
        where: (table, { inArray }) => inArray(table.id, articleIds),
        orderBy: [desc(articles.createdAt)],
        with: {
          author: {
            columns: {
              name: true,
              image: true,
            },
          },
          categories: {
            with: {
              category: true,
            },
          },
        },
      });
    } else {
      data = [];
    }

    const countResult = await db
      .select({ count: count() })
      .from(articles)
      .innerJoin(
        schema.articleCategories,
        eq(articles.id, schema.articleCategories.articleId)
      )
      .where(
        and(...conditions, eq(schema.articleCategories.categoryId, categoryId))
      );

    total = countResult[0].count;
  } else {
    // Standard query without category filter
    data = await db.query.articles.findMany({
      where: and(...conditions),
      limit,
      offset,
      orderBy: [desc(articles.createdAt)],
      with: {
        author: {
          columns: {
            name: true,
            image: true,
          },
        },
        categories: {
          with: {
            category: true,
          },
        },
      },
    });

    const totalResult = await db
      .select({ count: count() })
      .from(articles)
      .where(and(...conditions));

    total = totalResult[0].count;
  }

  const pageCount = Math.ceil(total / limit);

  return {
    data,
    pageCount,
    total,
  };
}

export async function getArticle(id: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const article = await db.query.articles.findFirst({
    where: eq(articles.id, id),
    with: {
      author: true,
      categories: {
        with: {
          category: true,
        },
      },
    },
  });

  if (!article) {
    return null;
  }

  const canRead = await hasPermissionAdmin(session.user.id, "post", "read");
  const isAuthor = article.authorId === session.user.id;
  const canListAll = await hasPermissionAdmin(
    session.user.id,
    "post",
    "list-all"
  );

  if (!canRead && !isAuthor && !canListAll) {
    throw new Error("Forbidden");
  }

  return article;
}

export async function createArticle(data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "post", "create");
  if (!canCreate) {
    throw new Error("Forbidden");
  }

  // Validate and sanitize input
  const { createArticleSchema } = await import("@/lib/security/validators");
  const validatedData = createArticleSchema.parse(data);

  let status = "DRAFT";
  let workflowState = "DRAFT";
  let publishedAt = null;
  let scheduledAt = null;
  let submittedForReviewAt = null;

  if (validatedData.action === "PUBLISH") {
    const canPublish = await hasPermissionAdmin(
      session.user.id,
      "post",
      "publish"
    );
    if (!canPublish) throw new Error("Forbidden");
    status = "PUBLISHED";
    workflowState = "READY_FOR_PUBLISH";
    publishedAt = new Date();
  } else if (validatedData.action === "SCHEDULE") {
    const canPublish = await hasPermissionAdmin(
      session.user.id,
      "post",
      "publish"
    );
    if (!canPublish) throw new Error("Forbidden");
    status = "SCHEDULED";
    workflowState = "READY_FOR_PUBLISH";
    scheduledAt = validatedData.scheduledAt
      ? new Date(validatedData.scheduledAt)
      : null;
  } else if (validatedData.action === "SUBMIT_REVIEW") {
    workflowState = "IN_REVIEW";
    submittedForReviewAt = new Date();
  }

  const [newArticle] = await db
    .insert(articles)
    .values({
      title: validatedData.title,
      slug: validatedData.slug,
      content: validatedData.content,
      excerpt: validatedData.excerpt || null,
      featuredImage: validatedData.featuredImage || null,
      status: status as any,
      workflowState: workflowState as any,
      authorId: session.user.id,
      publishedAt,
      scheduledAt,
      submittedForReviewAt,
      seoTitle: validatedData.seoTitle || null,
      seoDescription: validatedData.seoDescription || null,
      seoKeywords: validatedData.seoKeywords
        ? validatedData.seoKeywords.split(",").map((k: string) => k.trim())
        : [],
      ogImage: validatedData.ogImage || null,
      versionNumber: 1,
    })
    .returning();

  if (validatedData.categoryIds && validatedData.categoryIds.length > 0) {
    await db.insert(schema.articleCategories).values(
      validatedData.categoryIds.map((catId: string) => ({
        articleId: newArticle.id,
        categoryId: catId,
      }))
    );
  }

  // Create initial version
  await db.insert(schema.versions).values({
    articleId: newArticle.id,
    versionNumber: 1,
    content: validatedData.content,
  });

  revalidatePath("/admin/posts");
  return newArticle;
}

export async function updateArticle(id: string, data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  // Check permissions
  const canUpdateAll = await hasPermissionAdmin(
    session.user.id,
    "post",
    "update-all"
  );
  const canUpdateOwn = await hasPermissionAdmin(
    session.user.id,
    "post",
    "update-own"
  );

  if (!canUpdateAll && !canUpdateOwn) {
    throw new Error("Forbidden");
  }

  const existingArticle = await db.query.articles.findFirst({
    where: eq(articles.id, id),
  });

  if (!existingArticle) {
    throw new Error("Article not found");
  }

  if (!canUpdateAll && existingArticle.authorId !== session.user.id) {
    throw new Error("Forbidden");
  }

  // Validate and sanitize input
  const { updateArticleSchema } = await import("@/lib/security/validators");
  const validatedData = updateArticleSchema.parse({ ...data, id });

  let status = existingArticle.status;
  let workflowState = existingArticle.workflowState;
  let publishedAt = existingArticle.publishedAt;
  let scheduledAt = existingArticle.scheduledAt;
  let submittedForReviewAt = existingArticle.submittedForReviewAt;

  if (validatedData.action === "PUBLISH") {
    const canPublish = await hasPermissionAdmin(
      session.user.id,
      "post",
      "publish"
    );
    if (!canPublish) throw new Error("Forbidden");
    status = "PUBLISHED";
    workflowState = "READY_FOR_PUBLISH";
    publishedAt = new Date();
    scheduledAt = null; // Clear scheduled date if publishing now
  } else if (validatedData.action === "SCHEDULE") {
    const canPublish = await hasPermissionAdmin(
      session.user.id,
      "post",
      "publish"
    );
    if (!canPublish) throw new Error("Forbidden");
    status = "SCHEDULED";
    workflowState = "READY_FOR_PUBLISH";
    scheduledAt = validatedData.scheduledAt
      ? new Date(validatedData.scheduledAt)
      : null;
    publishedAt = null; // Clear published date if scheduling
  } else if (validatedData.action === "SUBMIT_REVIEW") {
    workflowState = "IN_REVIEW";
    submittedForReviewAt = new Date();
  } else if (validatedData.action === "DRAFT") {
    // If reverting to draft, we might want to keep publishedAt if it was already published?
    // For now, let's assume saving as draft doesn't unpublish unless explicitly requested (which we don't have a button for yet)
    // But if it was scheduled, and we save as draft, maybe we should keep it scheduled?
    // The current UI implies "Save Draft" just saves changes.
    // If it's already published, "Save Draft" should probably just update content but keep it published?
    // Or should it switch to DRAFT?
    // Usually "Save Draft" implies switching to draft status.
    // Let's stick to the requested action.
    status = "DRAFT";
    workflowState = "DRAFT";
    scheduledAt = null;
    publishedAt = null;
  }

  const [updatedArticle] = await db
    .update(articles)
    .set({
      title: validatedData.title,
      slug: validatedData.slug,
      content: validatedData.content,
      excerpt: validatedData.excerpt || null,
      featuredImage: validatedData.featuredImage || null,
      status: status as any,
      workflowState: workflowState as any,
      publishedAt,
      scheduledAt,
      submittedForReviewAt,
      updatedAt: new Date(),
      updatedBy: session.user.id,
      seoTitle: validatedData.seoTitle || null,
      seoDescription: validatedData.seoDescription || null,
      seoKeywords: validatedData.seoKeywords
        ? validatedData.seoKeywords.split(",").map((k: string) => k.trim())
        : [],
      ogImage: validatedData.ogImage || null,
      versionNumber: existingArticle.versionNumber + 1,
    })
    .where(eq(articles.id, id))
    .returning();

  // Sync categories: Delete all and re-insert
  await db
    .delete(schema.articleCategories)
    .where(eq(schema.articleCategories.articleId, id));

  if (validatedData.categoryIds && validatedData.categoryIds.length > 0) {
    await db.insert(schema.articleCategories).values(
      validatedData.categoryIds.map((catId: string) => ({
        articleId: id,
        categoryId: catId,
      }))
    );
  }

  // Create new version
  await db.insert(schema.versions).values({
    articleId: id,
    versionNumber: updatedArticle.versionNumber,
    content: validatedData.content,
  });

  revalidatePath("/admin/posts");
  return updatedArticle;
}
