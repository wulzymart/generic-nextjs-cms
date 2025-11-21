"use server";

import { db } from "@/db";
import { media } from "@/db/schema";
import { eq, and, like } from "drizzle-orm";
import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { FileItem, FolderItem, ImageOperation, SaveOptions } from "@/types/file-manager/file-manager-types";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const MEDIA_ROOT = "media"; // Default root folder inside public

// Helper to ensure path is safe and within allowed directory
function getSafePath(relativePath: string) {
  // Remove leading slash if present
  const cleanRelative = relativePath.startsWith("/") ? relativePath.slice(1) : relativePath;
  const fullPath = path.join(PUBLIC_DIR, MEDIA_ROOT, cleanRelative);
  
  // Ensure the path is within the public/media directory
  if (!fullPath.startsWith(path.join(PUBLIC_DIR, MEDIA_ROOT))) {
    throw new Error("Invalid path");
  }
  
  return fullPath;
}

function getRelativePath(fullPath: string) {
  const rootPath = path.join(PUBLIC_DIR, MEDIA_ROOT);
  let relative = fullPath.replace(rootPath, "");
  if (!relative.startsWith("/")) relative = "/" + relative;
  return relative;
}

export async function listFiles(dirPath: string): Promise<{ files: FileItem[]; folders: FolderItem[] }> {
  try {
    const fullPath = getSafePath(dirPath);
    
    // Ensure directory exists
    try {
      await fs.access(fullPath);
    } catch {
      await fs.mkdir(fullPath, { recursive: true });
    }

    const items = await fs.readdir(fullPath, { withFileTypes: true });
    
    const files: FileItem[] = [];
    const folders: FolderItem[] = [];

    for (const item of items) {
      // Skip .trash folder
      if (item.name === '.trash') {
        continue;
      }
      
      const itemPath = path.join(dirPath, item.name);
      const itemFullPath = path.join(fullPath, item.name);
      const stats = await fs.stat(itemFullPath);
      
      if (item.isDirectory()) {
        folders.push({
          id: `folder-${itemPath}`,
          name: item.name,
          path: itemPath,
          modified: stats.mtime.toISOString(),
        });
      } else {
        // Try to find in DB for extra metadata
        // Note: We might not have it in DB if it was added manually or before this system
        // For now, we'll just return basic info from FS
        
        // Use the API route to serve files
        const url = `/api/media${itemPath}`;
        const extension = path.extname(item.name).toLowerCase();
        const type = getMimeType(extension);
        
        files.push({
          id: `file-${itemPath}`,
          name: item.name,
          path: itemPath,
          type,
          size: stats.size,
          modified: stats.mtime.toISOString(),
          url,
        });
      }
    }

    return { files, folders };
  } catch (error) {
    console.error("Error listing files:", error);
    throw new Error("Failed to list files");
  }
}

export async function createFolder(dirPath: string, folderName: string) {
  try {
    const fullPath = getSafePath(path.join(dirPath, folderName));
    await fs.mkdir(fullPath, { recursive: true });
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error creating folder:", error);
    throw new Error("Failed to create folder");
  }
}

export async function deleteFile(filePath: string) {
  try {
    const fullPath = getSafePath(filePath);
    await fs.unlink(fullPath);
    
    // Also delete from DB
    await db.delete(media).where(eq(media.path, filePath));
    
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error deleting file:", error);
    throw new Error("Failed to delete file");
  }
}

export async function deleteFolder(folderPath: string) {
  try {
    const fullPath = getSafePath(folderPath);
    await fs.rm(fullPath, { recursive: true, force: true });
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error deleting folder:", error);
    throw new Error("Failed to delete folder");
  }
}

export async function renameFile(oldPath: string, newName: string) {
  try {
    const oldFullPath = getSafePath(oldPath);
    const dir = path.dirname(oldPath);
    const newPath = path.join(dir, newName);
    const newFullPath = getSafePath(newPath);
    
    await fs.rename(oldFullPath, newFullPath);
    
    // Update DB
    await db.update(media)
      .set({ 
        name: newName,
        path: newPath,
        updatedAt: new Date()
      })
      .where(eq(media.path, oldPath));
      
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error renaming file:", error);
    throw new Error("Failed to rename file");
  }
}

export async function moveFile(oldPath: string, targetPath: string) {
  try {
    const oldFullPath = getSafePath(oldPath);
    const fileName = path.basename(oldPath);
    const newPath = path.join(targetPath, fileName);
    const newFullPath = getSafePath(newPath);
    
    await fs.rename(oldFullPath, newFullPath);
    
    // Update DB
    await db.update(media)
      .set({ 
        path: newPath,
        updatedAt: new Date()
      })
      .where(eq(media.path, oldPath));
      
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error moving file:", error);
    throw new Error("Failed to move file");
  }
}

export async function copyFile(oldPath: string, targetPath: string) {
  try {
    const oldFullPath = getSafePath(oldPath);
    const fileName = path.basename(oldPath);
    const newPath = path.join(targetPath, fileName);
    const newFullPath = getSafePath(newPath);
    
    await fs.copyFile(oldFullPath, newFullPath);
    
    // Get file stats
    const stats = await fs.stat(newFullPath);
    const extension = path.extname(fileName).toLowerCase();
    const type = getMimeType(extension);
    
    // Insert into DB
    await db.insert(media).values({
      name: fileName,
      filename: fileName,
      path: newPath,
      type,
      size: stats.size,
    });
    
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error copying file:", error);
    throw new Error("Failed to copy file");
  }
}

export async function uploadFile(formData: FormData, dirPath: string) {
  try {
    const file = formData.get("file") as File;
    if (!file) throw new Error("No file provided");
    
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name;
    const filePath = path.join(dirPath, fileName);
    const fullPath = getSafePath(filePath);
    
    await fs.writeFile(fullPath, buffer);
    
    // Insert into DB
    const [newMedia] = await db.insert(media).values({
      name: fileName,
      filename: fileName,
      path: filePath,
      type: file.type,
      size: file.size,
    }).returning();
    
    revalidatePath("/admin/file-manager");
    
    return {
      id: newMedia.id,
      name: newMedia.name,
      path: newMedia.path,
      type: newMedia.type,
      size: newMedia.size,
      modified: newMedia.createdAt.toISOString(),
      url: `/api/media${newMedia.path}`,
    };
  } catch (error) {
    console.error("Error uploading file:", error);
    throw new Error("Failed to upload file");
  }
}



export async function editImage(
  filePath: string,
  operations: ImageOperation[],
  saveOptions: SaveOptions
) {
  try {
    const fullPath = getSafePath(filePath);
    
    // Read the file
    const fileBuffer = await fs.readFile(fullPath);
    let image = sharp(fileBuffer);
    
    // Apply operations
    for (const op of operations) {
      if (op.type === "resize") {
        image = image.resize({
          width: op.width,
          height: op.height,
          fit: op.maintainAspectRatio ? "contain" : "fill",
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        });
      } else if (op.type === "crop") {
        image = image.extract({
          left: Math.round(op.x),
          top: Math.round(op.y),
          width: Math.round(op.width),
          height: Math.round(op.height)
        });
      }
    }
    
    // Apply quality if specified
    if (saveOptions.quality) {
      const metadata = await image.metadata();
      if (metadata.format === "jpeg" || metadata.format === "jpg") {
        image = image.jpeg({ quality: saveOptions.quality });
      } else if (metadata.format === "png") {
        image = image.png({ quality: saveOptions.quality });
      } else if (metadata.format === "webp") {
        image = image.webp({ quality: saveOptions.quality });
      }
    }
    
    const processedImageBuffer = await image.toBuffer();
    
    // Determine save path
    let savePath = fullPath;
    let dbPath = filePath;
    let fileName = path.basename(filePath);
    
    if (!saveOptions.overwrite && saveOptions.newFilename) {
      const dir = path.dirname(fullPath);
      savePath = path.join(dir, saveOptions.newFilename);
      
      const dirRelative = path.dirname(filePath);
      dbPath = path.join(dirRelative, saveOptions.newFilename);
      fileName = saveOptions.newFilename;
    }
    
    // Save the file
    await fs.writeFile(savePath, processedImageBuffer);
    
    // Update DB
    const stats = await fs.stat(savePath);
    const extension = path.extname(fileName).toLowerCase();
    const type = getMimeType(extension);
    
    if (saveOptions.overwrite) {
      // Update existing record
      await db.update(media)
        .set({
          size: stats.size,
          updatedAt: new Date(),
        })
        .where(eq(media.path, dbPath));
        
    } else {
      // Insert new record
      await db.insert(media).values({
        id: crypto.randomUUID(),
        name: fileName,
        filename: fileName,
        path: dbPath,
        type,
        size: stats.size,
        altText: "",
        description: "",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    
    revalidatePath("/admin/file-manager");
    
  } catch (error) {
    console.error("Error editing image:", error);
    throw new Error("Failed to edit image");
  }
}

function getMimeType(extension: string): string {
  const mimeTypes: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain",
    ".csv": "text/csv",
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".json": "application/json",
    ".xml": "application/xml",
    ".zip": "application/zip",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
  };
  return mimeTypes[extension] || "application/octet-stream";
}

// Trash Operations

export async function moveToTrash(filePath: string, userId?: string) {
  try {
    const fullPath = getSafePath(filePath);
    
    // Create trash directory if it doesn't exist
    const trashDir = getSafePath('.trash');
    await fs.mkdir(trashDir, { recursive: true });
    
    // Generate unique trash path with timestamp
    const fileName = path.basename(filePath);
    const timestamp = Date.now();
    const trashPath = path.join('.trash', `${timestamp}-${fileName}`);
    const trashFullPath = getSafePath(trashPath);
    
    // Move file to trash
    await fs.rename(fullPath, trashFullPath);
    
    // Update database
    await db.update(media)
      .set({
        deletedAt: new Date(),
        deletedBy: userId || null,
        originalPath: filePath,
        path: trashPath,
        updatedAt: new Date(),
      })
      .where(eq(media.path, filePath));
      
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error moving to trash:", error);
    throw new Error("Failed to move to trash");
  }
}

export async function restoreFromTrash(trashPath: string) {
  try {
    const trashFullPath = getSafePath(trashPath);
    
    // Get original path from DB
    const [mediaItem] = await db.select()
      .from(media)
      .where(eq(media.path, trashPath));
      
    if (!mediaItem?.originalPath) {
      throw new Error("Cannot restore: original path not found");
    }
    
    const originalFullPath = getSafePath(mediaItem.originalPath);
    
    // Ensure parent directory exists
    const parentDir = path.dirname(originalFullPath);
    await fs.mkdir(parentDir, { recursive: true });
    
    // Move file back to original location
    await fs.rename(trashFullPath, originalFullPath);
    
    // Update database
    await db.update(media)
      .set({
        deletedAt: null,
        deletedBy: null,
        path: mediaItem.originalPath,
        originalPath: null,
        updatedAt: new Date(),
      })
      .where(eq(media.path, trashPath));
      
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error restoring from trash:", error);
    throw new Error("Failed to restore from trash");
  }
}

export async function permanentlyDelete(trashPath: string) {
  try {
    const fullPath = getSafePath(trashPath);
    
    // Delete file
    await fs.unlink(fullPath);
    
    // Delete from database
    await db.delete(media).where(eq(media.path, trashPath));
    
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error permanently deleting:", error);
    throw new Error("Failed to permanently delete");
  }
}

export async function listTrashedItems(): Promise<{ files: FileItem[]; folders: FolderItem[] }> {
  try {
    const trashDir = getSafePath('.trash');
    
    // Ensure trash directory exists
    try {
      await fs.access(trashDir);
    } catch {
      await fs.mkdir(trashDir, { recursive: true });
      return { files: [], folders: [] };
    }
    
    const items = await fs.readdir(trashDir, { withFileTypes: true });
    const files: FileItem[] = [];
    
    for (const item of items) {
      if (item.isFile()) {
        const itemPath = path.join('.trash', item.name);
        const itemFullPath = path.join(trashDir, item.name);
        const stats = await fs.stat(itemFullPath);
        
        // Get metadata from DB
        const [mediaItem] = await db.select()
          .from(media)
          .where(eq(media.path, itemPath));
        
        const extension = path.extname(item.name).toLowerCase();
        const type = getMimeType(extension);
        const url = `/api/media${itemPath}`;
        
        files.push({
          id: mediaItem?.id || `file-${itemPath}`,
          name: item.name,
          path: itemPath,
          type: mediaItem?.type || type,
          size: stats.size,
          modified: stats.mtime.toISOString(),
          url,
          deletedAt: mediaItem?.deletedAt?.toISOString(),
          deletedBy: mediaItem?.deletedBy || undefined,
          originalPath: mediaItem?.originalPath || undefined,
        });
      }
    }
    
    return { files, folders: [] };
  } catch (error) {
    console.error("Error listing trashed items:", error);
    throw new Error("Failed to list trashed items");
  }
}

export async function emptyTrash() {
  try {
    const trashDir = getSafePath('.trash');
    
    // Delete all files in trash directory
    await fs.rm(trashDir, { recursive: true, force: true });
    
    // Delete all trashed items from database
    await db.delete(media).where(like(media.path, '.trash/%'));
    
    // Recreate empty trash directory
    await fs.mkdir(trashDir, { recursive: true });
    
    revalidatePath("/admin/file-manager");
  } catch (error) {
    console.error("Error emptying trash:", error);
    throw new Error("Failed to empty trash");
  }
}

