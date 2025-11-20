// "use client";
// import type {
//   StorageAdapter,
//   FileItem,
//   FolderItem,
// } from "../types/file-manager/file-manager-types";
// import JSZip from "jszip";
// import FileSaver from "file-saver";
// import { createClient } from "@/lib/supabase/client";

// export interface SupabaseConfig {
//   bucketName: string;
// }

// export function createSupabaseAdapter(config: SupabaseConfig): StorageAdapter {
//   const { bucketName } = config;
  
//   // Helper function to get file type from name
//   const getFileType = (fileName: string): string => {
//     const extension = fileName.split(".").pop()?.toLowerCase() || "";

//     const mimeTypes: Record<string, string> = {
//       jpg: "image/jpeg",
//       jpeg: "image/jpeg",
//       png: "image/png",
//       gif: "image/gif",
//       webp: "image/webp",
//       svg: "image/svg+xml",
//       pdf: "application/pdf",
//       doc: "application/msword",
//       docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
//       xls: "application/vnd.ms-excel",
//       xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//       ppt: "application/vnd.ms-powerpoint",
//       pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
//       txt: "text/plain",
//       csv: "text/csv",
//       html: "text/html",
//       css: "text/css",
//       js: "application/javascript",
//       json: "application/json",
//       xml: "application/xml",
//       zip: "application/zip",
//       rar: "application/x-rar-compressed",
//       "7z": "application/x-7z-compressed",
//       tar: "application/x-tar",
//       gz: "application/gzip",
//       mp3: "audio/mpeg",
//       wav: "audio/wav",
//       mp4: "video/mp4",
//       webm: "video/webm",
//       avi: "video/x-msvideo",
//       mov: "video/quicktime",
//       mkv: "video/x-matroska",
//     };

//     return mimeTypes[extension] || "application/octet-stream";
//   };

//   const listObjects = async (
//     path: string,
//     fileTypes?: string[]
//   ): Promise<{ files: FileItem[]; folders: FolderItem[] }> => {
//     try {
//       const supabase = createClient();
      
//       // Normalize path for Supabase (remove leading slash, ensure trailing slash for folders)
//       const prefix =
//         path === "/"
//           ? ""
//           : path.substring(1).endsWith("/")
//           ? path.substring(1)
//           : path.substring(1) + "/";

//     // List all objects with the prefix
   
    
//     const { data: objects, error } = await supabase
//       .storage
//       .from(bucketName)
//       .list(prefix);

//     if (error) {
//       console.error("Error listing objects:", error);
//       throw error;
//     }

//     // Process folders
//     const folders: FolderItem[] = (objects || [])
//       .filter(item => !item.name.includes(".")) // Folders typically don't have file extensions
//       .map(folder => {
//         return {
//           id: `folder-${prefix}${folder.name}`,
//           name: folder.name,
//           path: `/${prefix}${folder.name}`,
//           modified: folder.metadata?.lastModified || new Date().toISOString(),
//         };
//       });

//     // Process files
//     const files: FileItem[] = await Promise.all(
//       (objects || [])
//         .filter(item => item.name.includes(".")) // Files typically have extensions
//         .map(async file => {
//           const filePath = `${prefix}${file.name}`;
//           const { data: { publicUrl } } = supabase
//             .storage
//             .from(bucketName)
//             .getPublicUrl(filePath);

//           return {
//             id: `file-${filePath}`,
//             name: file.name,
//             path: `/${filePath}`,
//             type: file.metadata?.mimetype || getFileType(file.name),
//             size: file.metadata?.size || 0,
//             modified: file.metadata?.lastModified || new Date().toISOString(),
//             url: publicUrl,
//           };
//         })
//     );

//     // Filter by file types if specified
//     let filteredFiles = files;
//     if (fileTypes && fileTypes.length > 0) {
//       filteredFiles = files.filter(file => fileTypes.includes(file.type));
//     }

//     return { files: filteredFiles, folders };
//   } catch (error) {
//     console.error("Error in listObjects:", error);
//     // Return empty arrays instead of throwing to prevent UI from breaking
//     return { files: [], folders: [] };
//   }
//   };

//   const createFolder = async (
//     parentPath: string,
//     folderName: string
//   ): Promise<void> => {
//     const supabase = createClient();
    
//     // Normalize parent path for Supabase
//     const normalizedParentPath =
//       parentPath === "/"
//         ? ""
//         : parentPath.substring(1).endsWith("/")
//         ? parentPath.substring(1)
//         : parentPath.substring(1) + "/";

//     // Create the folder key
//     const folderKey = `${normalizedParentPath}${folderName}/.emptyfile`;

//     // Create an empty file to represent the folder
//     const { error } = await supabase
//       .storage
//       .from(bucketName)
//       .upload(folderKey, new Blob([]), {
//         contentType: 'application/octet-stream',
//         upsert: true
//       });

//     if (error) {
//       console.error("Error creating folder:", error);
//       throw error;
//     }
//   };

//   const deleteObjects = async (items: FileItem[]): Promise<void> => {
//     const doubleCheck = confirm("Are you sure you want to delete these items?");
//     if (!doubleCheck) {
//       return;
//     }
    
//     // Process each item
//     for (const item of items) {
//       if (item.path.endsWith("/")) {
//         // For folders, we need to delete all objects with the folder prefix
//         await deleteFolder(item.path);
//       } else {
//         // For files, just delete the single object
//         await deleteFile(item.path);
//       }
//     }
//   };

//   const deleteFile = async (filePath: string): Promise<void> => {
//     const supabase = createClient();
    
//     // Remove leading slash for Supabase key
//     const key = filePath.substring(1);

//     const { error } = await supabase
//       .storage
//       .from(bucketName)
//       .remove([key]);

//     if (error) {
//       console.error("Error deleting file:", error);
//       throw error;
//     }
//   };

//   const deleteFolder = async (folderPath: string): Promise<void> => {
//     const supabase = createClient();
    
//     // Normalize folder path for Supabase
//     const prefix = folderPath.substring(1).endsWith("/")
//       ? folderPath.substring(1)
//       : folderPath.substring(1) + "/";

//     // List all objects in the folder
//     const { data: objects, error: listError } = await supabase
//       .storage
//       .from(bucketName)
//       .list(prefix, {
//         limit: 1000,
//         offset: 0,
//       });

//     if (listError) {
//       console.error("Error listing objects for deletion:", listError);
//       throw listError;
//     }

//     // Delete each object
//     for (const object of objects || []) {
//       const objectPath = `${prefix}${object.name}`;
//       const { error } = await supabase
//         .storage
//         .from(bucketName)
//         .remove([objectPath]);

//       if (error) {
//         console.error(`Error deleting object ${objectPath}:`, error);
//         throw error;
//       }
//     }
//   };

//   const renameObject = async (
//     item: FileItem,
//     newName: string
//   ): Promise<void> => {
//     const parentPath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

//     if (item.type === "folder") {
//       // For folders, we need to copy all objects with the old prefix to the new prefix
//       await renameFolder(item.path, `${parentPath}${newName}/`);
//     } else {
//       // For files, copy the object to the new key and delete the old one
//       const extension = item.name.includes(".")
//         ? item.name.substring(item.name.lastIndexOf("."))
//         : "";
//       const newNameWithExt = newName.includes(".")
//         ? newName
//         : `${newName}${extension}`;
//       await renameFile(item.path, `${parentPath}${newNameWithExt}`);
//     }
//   };

//   const renameFile = async (
//     oldPath: string,
//     newPath: string
//   ): Promise<void> => {
//     const supabase = createClient();
    
//     // Remove leading slashes for Supabase keys
//     const sourceKey = oldPath.substring(1);
//     const destinationKey = newPath.substring(1);

//     // Download the file
//     const { data: fileData, error: downloadError } = await supabase
//       .storage
//       .from(bucketName)
//       .download(sourceKey);

//     if (downloadError) {
//       console.error("Error downloading file for rename:", downloadError);
//       throw downloadError;
//     }

//     // Upload to the new location
//     const { error: uploadError } = await supabase
//       .storage
//       .from(bucketName)
//       .upload(destinationKey, fileData!, {
//         contentType: getFileType(sourceKey.split("/").pop() || ""),
//         upsert: true
//       });

//     if (uploadError) {
//       console.error("Error uploading file for rename:", uploadError);
//       throw uploadError;
//     }

//     // Delete the old file
//     const { error: deleteError } = await supabase
//       .storage
//       .from(bucketName)
//       .remove([sourceKey]);

//     if (deleteError) {
//       console.error("Error deleting old file after rename:", deleteError);
//       throw deleteError;
//     }
//   };

//   const renameFolder = async (
//     oldPath: string,
//     newPath: string
//   ): Promise<void> => {
//     const supabase = createClient();
    
//     // Normalize paths for Supabase
//     const oldPrefix = oldPath.substring(1).endsWith("/")
//       ? oldPath.substring(1)
//       : oldPath.substring(1) + "/";
//     const newPrefix = newPath.substring(1).endsWith("/")
//       ? newPath.substring(1)
//       : newPath.substring(1) + "/";

//     // List all objects in the folder
//     const { data: objects, error: listError } = await supabase
//       .storage
//       .from(bucketName)
//       .list(oldPrefix, {
//         limit: 1000,
//         offset: 0,
//       });

//     if (listError) {
//       console.error("Error listing objects for folder rename:", listError);
//       throw listError;
//     }

//     // Copy each object to the new prefix
//     for (const object of objects || []) {
//       const oldKey = `${oldPrefix}${object.name}`;
//       const newKey = `${newPrefix}${object.name}`;

//       // Download the file
//       const { data: fileData, error: downloadError } = await supabase
//         .storage
//         .from(bucketName)
//         .download(oldKey);

//       if (downloadError) {
//         console.error(`Error downloading object ${oldKey}:`, downloadError);
//         throw downloadError;
//       }

//       // Upload to the new location
//       const { error: uploadError } = await supabase
//         .storage
//         .from(bucketName)
//         .upload(newKey, fileData!, {
//           contentType: object.metadata?.mimetype || 'application/octet-stream',
//           upsert: true
//         });

//       if (uploadError) {
//         console.error(`Error uploading object ${newKey}:`, uploadError);
//         throw uploadError;
//       }

//       // Delete the old object
//       const { error: deleteError } = await supabase
//         .storage
//         .from(bucketName)
//         .remove([oldKey]);

//       if (deleteError) {
//         console.error(`Error deleting old object ${oldKey}:`, deleteError);
//         throw deleteError;
//       }
//     }
//   };

//   const moveObjects = async (
//     items: FileItem[],
//     targetPath: string
//   ): Promise<void> => {
//     // Normalize target path for Supabase
//     const normalizedTargetPath =
//       targetPath === "/"
//         ? ""
//         : targetPath.substring(1).endsWith("/")
//         ? targetPath.substring(1)
//         : targetPath.substring(1) + "/";

//     // Process each item
//     for (const item of items) {
//       const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

//       // Skip if trying to move to the same folder
//       if (sourcePath === targetPath) continue;

//       if (item.type === "folder") {
//         // For folders, we need to copy all objects with the old prefix to the new prefix
//         await renameFolder(item.path, `/${normalizedTargetPath}${item.name}/`);
//       } else {
//         // For files, copy the object to the new key and delete the old one
//         await renameFile(item.path, `/${normalizedTargetPath}${item.name}`);
//       }
//     }
//   };

//   const copyObjects = async (
//     items: FileItem[],
//     targetPath: string
//   ): Promise<void> => {
    
//     // Normalize target path for Supabase
//     const normalizedTargetPath =
//       targetPath === "/"
//         ? ""
//         : targetPath.substring(1).endsWith("/")
//         ? targetPath.substring(1)
//         : targetPath.substring(1) + "/";

//     // Process each item
//     for (const item of items) {
//       const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

//       // Skip if trying to copy to the same folder
//       if (sourcePath === targetPath) continue;

//       if (item.type === "folder") {
//         // For folders, we need to copy all objects with the prefix
//         await copyFolder(item.path, `/${normalizedTargetPath}${item.name}/`);
//       } else {
//         // For files, copy the object to the new key
//         await copyFile(item.path, `/${normalizedTargetPath}${item.name}`);
//       }
//     }
//   };

//   const copyFile = async (
//     sourcePath: string,
//     destinationPath: string
//   ): Promise<void> => {
//     const supabase = createClient();
    
//     // Remove leading slashes for Supabase keys
//     const sourceKey = sourcePath.substring(1);
//     const destinationKey = destinationPath.substring(1);

//     // Download the file
//     const { data: fileData, error: downloadError } = await supabase
//       .storage
//       .from(bucketName)
//       .download(sourceKey);

//     if (downloadError) {
//       console.error("Error downloading file for copy:", downloadError);
//       throw downloadError;
//     }

//     // Upload to the new location
//     const { error: uploadError } = await supabase
//       .storage
//       .from(bucketName)
//       .upload(destinationKey, fileData!, {
//         contentType: getFileType(sourceKey.split("/").pop() || ""),
//         upsert: true
//       });

//     if (uploadError) {
//       console.error("Error uploading file for copy:", uploadError);
//       throw uploadError;
//     }
//   };

//   const copyFolder = async (
//     sourcePath: string,
//     destinationPath: string
//   ): Promise<void> => {
//     const supabase = createClient();
    
//     // Normalize paths for Supabase
//     const sourcePrefix = sourcePath.substring(1).endsWith("/")
//       ? sourcePath.substring(1)
//       : sourcePath.substring(1) + "/";
//     const destinationPrefix = destinationPath.substring(1).endsWith("/")
//       ? destinationPath.substring(1)
//       : destinationPath.substring(1) + "/";

//     // List all objects in the folder
//     const { data: objects, error: listError } = await supabase
//       .storage
//       .from(bucketName)
//       .list(sourcePrefix, {
//         limit: 1000,
//         offset: 0,
//       });

//     if (listError) {
//       console.error("Error listing objects for folder copy:", listError);
//       throw listError;
//     }

//     // Copy each object to the new prefix
//     for (const object of objects || []) {
//       const sourceKey = `${sourcePrefix}${object.name}`;
//       const destinationKey = `${destinationPrefix}${object.name}`;

//       // Download the file
//       const { data: fileData, error: downloadError } = await supabase
//         .storage
//         .from(bucketName)
//         .download(sourceKey);

//       if (downloadError) {
//         console.error(`Error downloading object ${sourceKey}:`, downloadError);
//         throw downloadError;
//       }

//       // Upload to the new location
//       const { error: uploadError } = await supabase
//         .storage
//         .from(bucketName)
//         .upload(destinationKey, fileData!, {
//           contentType: object.metadata?.mimetype || 'application/octet-stream',
//           upsert: true
//         });

//       if (uploadError) {
//         console.error(`Error uploading object ${destinationKey}:`, uploadError);
//         throw uploadError;
//       }
//     }
//   };

//   const generateThumbnail = async (file: FileItem): Promise<string> => {
//     // For client-side, we'll use the server API to generate thumbnails
//     if (!file.type.startsWith("image/")) {
//       return "";
//     }

//     try {
//       const response = await fetch("/api/file-manager/thumbnail", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           file,
//           supabaseConfig: config,
//         }),
//       });

//       if (!response.ok) {
//         throw new Error("Failed to generate thumbnail");
//       }

//       const data = await response.json();
//       return data.thumbnailUrl;
//     } catch (error) {
//       console.error("Error generating thumbnail:", error);
//       return "";
//     }
//   };

//   const resizeImage = async (
//     file: FileItem,
//     width: number,
//     height: number,
//     quality: number
//   ): Promise<void> => {
//     // For client-side, we'll use the server API to resize images
//     if (!file.type.startsWith("image/")) {
//       throw new Error("Not an image file");
//     }

//     try {
//       const response = await fetch("/api/file-manager/resize", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           file,
//           width,
//           height,
//           quality,
//           supabaseConfig: config,
//         }),
//       });

//       if (!response.ok) {
//         throw new Error("Failed to resize image");
//       }
//     } catch (error) {
//       console.error("Error resizing image:", error);
//       throw error;
//     }
//   };

//   const downloadFile = async (file: FileItem): Promise<void> => {
//     // For client-side, we'll use the file's URL to trigger a download
//     if (file.url) {
//       const link = document.createElement("a");
//       link.href = file.url;
//       link.download = file.name;
//       document.body.appendChild(link);
//       link.click();
//       document.body.removeChild(link);
//     }
//   };

//   const downloadMultipleFiles = async (items: FileItem[]): Promise<void> => {
//     // For multiple files, we'll create a zip file
//     const zip = new JSZip();

//     // Add files to the zip
//     for (const item of items) {
//       if (item.type === "folder") {
//         // For folders, we need to add all files in the folder
//         await addFolderToZip(item, zip);
//       } else {
//         // For files, add the single file
//         await addFileToZip(item, zip);
//       }
//     }

//     // Generate the zip file
//     const zipBlob = await zip.generateAsync({ type: "blob" });

//     // Trigger download of the zip file
//     FileSaver.saveAs(zipBlob, "download.zip");
//   };

//   const addFileToZip = async (file: FileItem, zip: JSZip): Promise<void> => {
//     try {
//       const response = await fetch(file.url);
//       if (!response.ok) {
//         throw new Error(`Failed to fetch ${file.name}`);
//       }
//       const blob = await response.blob();
//       zip.file(file.name, blob);
//     } catch (error) {
//       console.error(`Error adding ${file.name} to zip:`, error);
//     }
//   };

//   const addFolderToZip = async (
//     folder: FileItem,
//     zip: JSZip
//   ): Promise<void> => {
//     // Create a folder in the zip
//     const folderZip = zip.folder(folder.name);
//     if (!folderZip) return;

//     // List all objects in the folder
//     const { files, folders } = await listObjects(folder.path);

//     // Add all files in the folder
//     for (const file of files) {
//       try {
//         const response = await fetch(file.url);
//         if (!response.ok) {
//           throw new Error(`Failed to fetch ${file.name}`);
//         }
//         const blob = await response.blob();
//         folderZip.file(file.name, blob);
//       } catch (error) {
//         console.error(`Error adding ${file.name} to zip:`, error);
//       }
//     }

//     // Recursively add all subfolders
//     for (const subfolder of folders) {
//       const subfolderItem: FileItem = {
//         ...subfolder,
//         type: "folder",
//         size: 0,
//         url: "",
//       };
//       await addFolderToZip(subfolderItem, folderZip);
//     }
//   };

//   const listAllFolders = async (rootPath: string): Promise<FileItem[]> => {
 
//     const allFolders: FileItem[] = [];

//     // Add root folder
//     allFolders.push({
//       id: "root",
//       name: "Root",
//       path: "/",
//       type: "folder",
//       size: 0,
//       modified: new Date().toISOString(),
//       url: "",
//     });

//     // Function to recursively list folders
//     const listFoldersRecursive = async (path: string) => {
//       const { folders } = await listObjects(path);

//       for (const folder of folders) {
//         allFolders.push({
//           ...folder,
//           type: "folder",
//           size: 0,
//           url: "",
//         });

//         // Recursively list subfolders
//         await listFoldersRecursive(folder.path);
//       }
//     };

//     // Start recursive listing from root
//     await listFoldersRecursive(rootPath);

//     return allFolders;
//   };

//   const uploadFile = async (
//     file: File,
//     path: string,
//     onProgress: (progress: number) => void
//   ): Promise<FileItem> => {
//     const supabase = createClient();
    
//     // Normalize path for Supabase
//     const normalizedPath =
//       path === "/"
//         ? ""
//         : path.substring(1).endsWith("/")
//         ? path.substring(1)
//         : path.substring(1) + "/";
//     const key = `${normalizedPath}${file.name}`;

//     try {
//       // Simulate progress since Supabase doesn't provide progress
//       onProgress(50);

//       const { error } = await supabase
//         .storage
//         .from(bucketName)
//         .upload(key, file, {
//           contentType: file.type,
//           upsert: true
//         });

//       if (error) {
//         console.error("Error uploading file:", error);
//         throw error;
//       }

//       // Upload complete
//       onProgress(100);

//       // Get the public URL for the uploaded file
//       const { data: { publicUrl } } = supabase
//         .storage
//         .from(bucketName)
//         .getPublicUrl(key);

//       // Return the file item
//       return {
//         id: `file-${key}`,
//         name: file.name,
//         path: `/${key}`,
//         type: file.type,
//         size: file.size,
//         modified: new Date().toISOString(),
//         url: publicUrl,
//       };
//     } catch (error) {
//       console.error("Error uploading file:", error);
//       throw error;
//     }
//   };

//   return {
//     listObjects,
//     createFolder,
//     deleteObjects,
//     renameObject,
//     moveObjects,
//     copyObjects,
//     generateThumbnail,
//     resizeImage,
//     downloadFile,
//     downloadMultipleFiles,
//     listAllFolders,
//     uploadFile,
//   };
// }