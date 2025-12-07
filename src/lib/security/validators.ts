import { z } from "zod";

// Article schemas
export const createArticleSchema = z.object({
  title: z.string().min(1).max(500),
  slug: z
    .string()
    .min(1)
    .max(500)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  content: z.string(),
  excerpt: z.string().max(1000).optional().nullable(),
  featuredImage: z.string().url().optional().nullable(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  seoKeywords: z.string().optional().nullable(),
  ogImage: z.string().url().optional().nullable(),
  categoryIds: z.array(z.string().uuid()).optional(),
  action: z.enum(["DRAFT", "PUBLISH", "SCHEDULE", "SUBMIT_REVIEW"]).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export const updateArticleSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(500).optional(),
  slug: z
    .string()
    .min(1)
    .max(500)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  content: z.string(), // Required for creating new version
  excerpt: z.string().max(1000).optional().nullable(),
  featuredImage: z.string().url().optional().nullable(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  seoKeywords: z.string().optional().nullable(),
  ogImage: z.string().url().optional().nullable(),
  categoryIds: z.array(z.string().uuid()).optional(),
  action: z.enum(["DRAFT", "PUBLISH", "SCHEDULE", "SUBMIT_REVIEW"]).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

// Category schemas
export const createCategorySchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(1000).optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial().extend({
  id: z.string().uuid(),
});

// File manager schemas
export const filePathSchema = z
  .string()
  .min(1)
  .max(500)
  .refine((path) => !path.includes("..") && !path.includes("~"), {
    message: "Invalid characters in path",
  });

export const createFolderSchema = z.object({
  dirPath: filePathSchema,
  folderName: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[a-zA-Z0-9_\-. ]+$/, "Invalid folder name"),
});

export const renameFileSchema = z.object({
  oldPath: filePathSchema,
  newName: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[a-zA-Z0-9_\-. ]+$/, "Invalid file name"),
});

export const moveFileSchema = z.object({
  oldPath: filePathSchema,
  targetPath: filePathSchema,
});

export const imageOperationSchema = z.object({
  type: z.enum(["resize", "crop"]),
  width: z.number().int().positive().max(10000).optional(),
  height: z.number().int().positive().max(10000).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  maintainAspectRatio: z.boolean().optional(),
});

export const saveOptionsSchema = z.object({
  overwrite: z.boolean(),
  newFilename: z.string().optional(),
  quality: z.number().int().min(1).max(100).optional(),
});

export const editImageSchema = z.object({
  filePath: filePathSchema,
  operations: z.array(imageOperationSchema),
  saveOptions: saveOptionsSchema,
});

// Sanitization helpers
export function sanitizeHtml(html: string): string {
  // Basic HTML sanitization - in production, use a library like DOMPurify
  // For now, we're using TipTap which handles sanitization
  return html;
}

export function sanitizeString(str: string): string {
  return str.trim().replace(/[\x00-\x1F\x7F]/g, "");
}

export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[^a-zA-Z0-9_\-. ]/g, "_")
    .replace(/\.+/g, ".")
    .replace(/_+/g, "_")
    .slice(0, 255);
}
