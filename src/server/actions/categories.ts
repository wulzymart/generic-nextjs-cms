"use server";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";

export async function getCategories() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canList = await hasPermissionAdmin(session.user.id, "category", "list");
  if (!canList) {
    throw new Error("Forbidden");
  }

  const data = await db.query.categories.findMany({
    orderBy: [asc(categories.name)],
  });
  return data;
}

export async function getCategory(id: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canRead = await hasPermissionAdmin(session.user.id, "category", "read");
  if (!canRead) {
    throw new Error("Forbidden");
  }

  const category = await db.query.categories.findFirst({
    where: eq(categories.id, id),
  });

  return category;
}

import { revalidatePath } from "next/cache";

export async function createCategory(data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canCreate = await hasPermissionAdmin(
    session.user.id,
    "category",
    "create"
  );
  if (!canCreate) {
    throw new Error("Forbidden");
  }

  // Validate input
  const { createCategorySchema } = await import("@/lib/security/validators");
  const validatedData = createCategorySchema.parse(data);

  const [newCategory] = await db
    .insert(categories)
    .values({
      name: validatedData.name,
      slug: validatedData.slug,
      description: validatedData.description || null,
    })
    .returning();

  revalidatePath("/admin/categories");
  return newCategory;
}

export async function updateCategory(id: string, data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canUpdate = await hasPermissionAdmin(
    session.user.id,
    "category",
    "update"
  );
  if (!canUpdate) {
    throw new Error("Forbidden");
  }

  // Validate input
  const { updateCategorySchema } = await import("@/lib/security/validators");
  const validatedData = updateCategorySchema.parse({ ...data, id });

  const [updatedCategory] = await db
    .update(categories)
    .set({
      name: validatedData.name,
      slug: validatedData.slug,
      description: validatedData.description || null,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  revalidatePath("/admin/categories");
  return updatedCategory;
}

export async function deleteCategory(id: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canDelete = await hasPermissionAdmin(
    session.user.id,
    "category",
    "delete"
  );
  if (!canDelete) {
    throw new Error("Forbidden");
  }

  await db.delete(categories).where(eq(categories.id, id));
  revalidatePath("/admin/categories");
  return { success: true };
}
