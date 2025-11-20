"use server";

import { db } from "@/db";
import { articles, user } from "@/db/schema";
import * as schema from "@/db/schema";
import { hasPermissionAdmin } from "@/lib/auth";
import { auth } from "@/lib/auth";
import { desc, eq, and, count } from "drizzle-orm";
import { headers } from "next/headers";

export type Article = typeof articles.$inferSelect & {
  author: {
    name: string;
    image: string | null;
  };
  seoKeywords: string[] | null;
};

export async function getArticles({
  page = 1,
  limit = 10,
  query,
}: {
  page?: number;
  limit?: number;
  query?: string;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  console.log(session.user);
  

  const canListAll = await hasPermissionAdmin(session.user.id, "post", "list-all");
  const canListOwn = await hasPermissionAdmin(session.user.id, "post", "list-own");

  if (!canListAll && !canListOwn) {
    throw new Error("Forbidden");
  }

  const offset = (page - 1) * limit;

  let whereClause = undefined;
  
  if (!canListAll) {
    whereClause = eq(articles.authorId, session.user.id);
  }

  // TODO: Add search query filtering if needed

  const data = await db.query.articles.findMany({
    where: whereClause,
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
    },
  });

  const totalResult = await db
    .select({ count: count() })
    .from(articles)
    .where(whereClause);
    
  const total = totalResult[0].count;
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
    },
  });

  if (!article) {
    return null;
  }

  const canRead = await hasPermissionAdmin(session.user.id, "post", "read");
  const isAuthor = article.authorId === session.user.id;
  const canListAll = await hasPermissionAdmin(session.user.id, "post", "list-all");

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

  const canPublish = await hasPermissionAdmin(session.user.id, "post", "publish");

  let status = "DRAFT";
  let workflowState = "DRAFT";
  let publishedAt = null;
  let scheduledAt = null;
  let submittedForReviewAt = null;

  if (data.action === "PUBLISH") {
    if (!canPublish) throw new Error("Forbidden: Cannot publish");
    status = "PUBLISHED";
    workflowState = "READY_FOR_PUBLISH";
    publishedAt = new Date();
  } else if (data.action === "SCHEDULE") {
    if (!canPublish) throw new Error("Forbidden: Cannot publish");
    status = "SCHEDULED";
    workflowState = "READY_FOR_PUBLISH";
    scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : new Date();
  } else if (data.action === "SUBMIT_REVIEW") {
    status = "DRAFT";
    workflowState = "IN_REVIEW";
    submittedForReviewAt = new Date();
  }

  const seoKeywords = data.seoKeywords ? data.seoKeywords.split(",").map((k: string) => k.trim()) : [];

  const [newArticle] = await db
    .insert(articles)
    .values({
      title: data.title,
      slug: data.slug,
      content: data.content,
      excerpt: data.excerpt,
      categoryId: data.categoryId,
      featuredImage: data.featuredImage,
      authorId: session.user.id,
      status: status as any,
      workflowState: workflowState as any,
      publishedAt,
      scheduledAt,
      submittedForReviewAt,
      versionNumber: 1,
      seoTitle: data.seoTitle || data.title,
      seoDescription: data.seoDescription,
      seoKeywords,
      ogImage: data.ogImage || data.featuredImage,
    })
    .returning();

  await db.insert(schema.versions).values({
    articleId: newArticle.id,
    versionNumber: 1,
    content: data.content,
  });

  return newArticle;
}

export async function updateArticle(id: string, data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const article = await db.query.articles.findFirst({
    where: eq(articles.id, id),
  });

  if (!article) {
    throw new Error("Not found");
  }

  const isAuthor = article.authorId === session.user.id;
  const canUpdateOwn = await hasPermissionAdmin(session.user.id, "post", "update-own");
  const canUpdateAll = await hasPermissionAdmin(session.user.id, "post", "update-all");

  if (isAuthor && !canUpdateOwn) throw new Error("Forbidden");
  if (!isAuthor && !canUpdateAll) throw new Error("Forbidden");

  const canPublish = await hasPermissionAdmin(session.user.id, "post", "publish");

  let status = article.status;
  let workflowState = article.workflowState;
  let publishedAt = article.publishedAt;
  let scheduledAt = article.scheduledAt;
  let submittedForReviewAt = article.submittedForReviewAt;

  if (data.action === "PUBLISH") {
    if (!canPublish) throw new Error("Forbidden: Cannot publish");
    status = "PUBLISHED";
    workflowState = "READY_FOR_PUBLISH";
    publishedAt = new Date();
  } else if (data.action === "SCHEDULE") {
    if (!canPublish) throw new Error("Forbidden: Cannot publish");
    status = "SCHEDULED";
    workflowState = "READY_FOR_PUBLISH";
    scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : new Date();
  } else if (data.action === "SUBMIT_REVIEW") {
    status = "DRAFT";
    workflowState = "IN_REVIEW";
    submittedForReviewAt = new Date();
  } else if (data.action === "DRAFT") {
    status = "DRAFT";
    workflowState = "DRAFT";
  }

  const seoKeywords = data.seoKeywords ? data.seoKeywords.split(",").map((k: string) => k.trim()) : [];
  const newVersionNumber = article.versionNumber + 1;

  const [updatedArticle] = await db
    .update(articles)
    .set({
      title: data.title,
      slug: data.slug,
      content: data.content,
      excerpt: data.excerpt,
      categoryId: data.categoryId,
      featuredImage: data.featuredImage,
      status: status as any,
      workflowState: workflowState as any,
      publishedAt,
      scheduledAt,
      submittedForReviewAt,
      updatedAt: new Date(),
      updatedBy: session.user.id,
      versionNumber: newVersionNumber,
      seoTitle: data.seoTitle || data.title,
      seoDescription: data.seoDescription,
      seoKeywords,
      ogImage: data.ogImage || data.featuredImage,
    })
    .where(eq(articles.id, id))
    .returning();

  await db.insert(schema.versions).values({
    articleId: id,
    versionNumber: newVersionNumber,
    content: data.content,
  });

  return updatedArticle;
}
