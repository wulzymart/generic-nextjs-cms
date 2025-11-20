"use server";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";

export async function getCategories(type?: "ARTICLE" | "GALLERY") {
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

  const whereClause = type ? eq(categories.type, type) : undefined;

  const data = await db.query.categories.findMany({
    where: whereClause,
    orderBy: [desc(categories.createdAt)],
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

export async function createCategory(data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "category", "create");
  if (!canCreate) {
    throw new Error("Forbidden");
  }

  const [newCategory] = await db
    .insert(categories)
    .values({
      name: data.name,
      slug: data.slug,
      type: data.type,
      description: data.description,
    })
    .returning();

  return newCategory;
}

export async function updateCategory(id: string, data: any) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canUpdate = await hasPermissionAdmin(session.user.id, "category", "update");
  if (!canUpdate) {
    throw new Error("Forbidden");
  }

  const [updatedCategory] = await db
    .update(categories)
    .set({
      name: data.name,
      slug: data.slug,
      type: data.type,
      description: data.description,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  return updatedCategory;
}

export async function deleteCategory(id: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const canDelete = await hasPermissionAdmin(session.user.id, "category", "delete");
  if (!canDelete) {
    throw new Error("Forbidden");
  }

  await db.delete(categories).where(eq(categories.id, id));
  return { success: true };
}
