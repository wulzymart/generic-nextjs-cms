"use client";
import type {
  StorageAdapter,
  FileItem,
  FolderItem,
  S3Config,
} from "../types/file-manager/file-manager-types";
import JSZip from "jszip";
import FileSaver from "file-saver";
import {
  S3Client,
  ListObjectsV2Command,
  PutObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function createS3Adapter(config: S3Config): StorageAdapter {
  const s3Client = new S3Client({
    region: config.region || "us-east-1",
    credentials: {
      accessKeyId: config.credentials.accessKeyId,
      secretAccessKey: config.credentials.secretAccessKey,
    },
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
  });

  const bucketName = config.bucketName;

  const getSignedUrlForObject = async (
    key: string,
    expiresIn = 3600
  ): Promise<string> => {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    return getSignedUrl(s3Client, command, { expiresIn });
  };

  const listObjects = async (
    path: string,
    fileTypes?: string[]
  ): Promise<{ files: FileItem[]; folders: FolderItem[] }> => {
    // Normalize path for S3 (remove leading slash, ensure trailing slash for folders)
    const prefix =
      path === "/"
        ? ""
        : path.substring(1).endsWith("/")
        ? path.substring(1)
        : path.substring(1) + "/";

    const command = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix,
      Delimiter: "/",
    });

    const response = await s3Client.send(command);

    // Process folders (CommonPrefixes)
    const folders: FolderItem[] = (response.CommonPrefixes || []).map(
      (prefix) => {
        const name = prefix.Prefix!.split("/").filter(Boolean).pop() || "";
        return {
          id: `folder-${prefix.Prefix}`,
          name,
          path: `/${prefix.Prefix}`,
          modified: new Date().toISOString(), // S3 doesn't provide modification date for prefixes
        };
      }
    );

    // Process files (Contents)
    // @ts-expect-error expect error
    const files: FileItem[] = (response.Contents || [])
      .filter((item) => !item.Key!.endsWith("/") && item.Key !== prefix) // Filter out folders and current directory
      .map(async (item) => {
        const name = item.Key!.split("/").pop() || "";
        const path = `/${item.Key}`;
        const type = getFileType(name);
        const url =  await getSignedUrlForObject(item.Key!);

        return {
          id: `file-${item.Key}`,
          name,
          path,
          type,
          size: item.Size || 0,
          modified:
            item.LastModified?.toISOString() || new Date().toISOString(),
          url,
        };
      });

    // Resolve all file promises
    const resolvedFiles = await Promise.all(files);

    // Filter by file types if specified
    let filteredFiles = resolvedFiles;
    if (fileTypes && fileTypes.length > 0) {
      filteredFiles = resolvedFiles.filter((file) =>
        fileTypes.includes(file.type)
      );
    }

    return { files: filteredFiles, folders };
  };

  const createFolder = async (
    parentPath: string,
    folderName: string
  ): Promise<void> => {
    // Normalize parent path for S3
    const normalizedParentPath =
      parentPath === "/"
        ? ""
        : parentPath.substring(1).endsWith("/")
        ? parentPath.substring(1)
        : parentPath.substring(1) + "/";

    // Create the folder key (S3 folders are just objects with keys ending in '/')
    const folderKey = `${normalizedParentPath}${folderName}/`;

    // Create an empty object with the folder key
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: folderKey,
      Body: "",
    });

    await s3Client.send(command);
  };

  const deleteObjects = async (items: FileItem[]): Promise<void> => {
   const doubleCheck = confirm("Are you sure you want to delete these items?");
   if (!doubleCheck) {
      return;
    }
    // Process each item
    for (const item of items) {
      if (item.type === "folder") {
        // For folders, we need to delete all objects with the folder prefix
        await deleteFolder(item.path);
      } else {
        // For files, just delete the single object
        await deleteFile(item.path);
      }
    }
  };

  const deleteFile = async (filePath: string): Promise<void> => {
    // Remove leading slash for S3 key
    const key = filePath.substring(1);

    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    await s3Client.send(command);
  };

  const deleteFolder = async (folderPath: string): Promise<void> => {
    // Normalize folder path for S3
    const prefix = folderPath.substring(1).endsWith("/")
      ? folderPath.substring(1)
      : folderPath.substring(1) + "/";

    // List all objects in the folder
    // const listCommand = new ListObjectsV2Command({
    //   Bucket: bucketName,
    //   Prefix: prefix,
    // });

    let isTruncated = true;
    let continuationToken: string | undefined = undefined;

    while (isTruncated) {
      const listParams: any = {
        Bucket: bucketName,
        Prefix: prefix,
      };

      if (continuationToken) {
        listParams.ContinuationToken = continuationToken;
      }

      const listResponse = await s3Client.send(
        new ListObjectsV2Command(listParams)
      );

      // Delete each object
      for (const object of listResponse.Contents || []) {
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: object.Key,
          })
        );
      }

      isTruncated = !!listResponse.IsTruncated;
      continuationToken = listResponse.NextContinuationToken;
    }
  };

  const renameObject = async (
    item: FileItem,
    newName: string
  ): Promise<void> => {
    const parentPath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

    if (item.type === "folder") {
      // For folders, we need to copy all objects with the old prefix to the new prefix
      await renameFolder(item.path, `${parentPath}${newName}/`);
    } else {
      // For files, copy the object to the new key and delete the old one
      const extension = item.name.includes(".")
        ? item.name.substring(item.name.lastIndexOf("."))
        : "";
      const newNameWithExt = newName.includes(".")
        ? newName
        : `${newName}${extension}`;
      await renameFile(item.path, `${parentPath}${newNameWithExt}`);
    }
  };

  const renameFile = async (
    oldPath: string,
    newPath: string
  ): Promise<void> => {
    // Remove leading slashes for S3 keys
    const sourceKey = oldPath.substring(1);
    const destinationKey = newPath.substring(1);

    // Copy the object to the new key
    const copyCommand = new CopyObjectCommand({
      Bucket: bucketName,
      CopySource: `${bucketName}/${sourceKey}`,
      Key: destinationKey,
    });

    await s3Client.send(copyCommand);

    // Delete the old object
    const deleteCommand = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: sourceKey,
    });

    await s3Client.send(deleteCommand);
  };

  const renameFolder = async (
    oldPath: string,
    newPath: string
  ): Promise<void> => {
    // Normalize paths for S3
    const oldPrefix = oldPath.substring(1).endsWith("/")
      ? oldPath.substring(1)
      : oldPath.substring(1) + "/";
    const newPrefix = newPath.substring(1).endsWith("/")
      ? newPath.substring(1)
      : newPath.substring(1) + "/";

    // List all objects in the folder
    // const listCommand = new ListObjectsV2Command({
    //   Bucket: bucketName,
    //   Prefix: oldPrefix,
    // });

    let isTruncated = true;
    let continuationToken: string | undefined = undefined;

    while (isTruncated) {
      const listParams: any = {
        Bucket: bucketName,
        Prefix: oldPrefix,
      };

      if (continuationToken) {
        listParams.ContinuationToken = continuationToken;
      }

      const listResponse = await s3Client.send(
        new ListObjectsV2Command(listParams)
      );

      // Copy each object to the new prefix
      for (const object of listResponse.Contents || []) {
        const oldKey = object.Key!;
        const relativePath = oldKey.substring(oldPrefix.length);
        const newKey = newPrefix + relativePath;

        // Copy the object to the new key
        await s3Client.send(
          new CopyObjectCommand({
            Bucket: bucketName,
            CopySource: `${bucketName}/${oldKey}`,
            Key: newKey,
          })
        );

        // Delete the old object
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: oldKey,
          })
        );
      }

      isTruncated = !!listResponse.IsTruncated;
      continuationToken = listResponse.NextContinuationToken;
    }
  };

  const moveObjects = async (
    items: FileItem[],
    targetPath: string
  ): Promise<void> => {
    // Normalize target path for S3
    const normalizedTargetPath =
      targetPath === "/"
        ? ""
        : targetPath.substring(1).endsWith("/")
        ? targetPath.substring(1)
        : targetPath.substring(1) + "/";

    // Process each item
    for (const item of items) {
      const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

      // Skip if trying to move to the same folder
      if (sourcePath === targetPath) continue;

      if (item.type === "folder") {
        // For folders, we need to copy all objects with the old prefix to the new prefix
        await renameFolder(item.path, `/${normalizedTargetPath}${item.name}/`);
      } else {
        // For files, copy the object to the new key and delete the old one
        await renameFile(item.path, `/${normalizedTargetPath}${item.name}`);
      }
    }
  };

  const copyObjects = async (
    items: FileItem[],
    targetPath: string
  ): Promise<void> => {
    // Normalize target path for S3
    const normalizedTargetPath =
      targetPath === "/"
        ? ""
        : targetPath.substring(1).endsWith("/")
        ? targetPath.substring(1)
        : targetPath.substring(1) + "/";

    // Process each item
    for (const item of items) {
      const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1);

      // Skip if trying to copy to the same folder
      if (sourcePath === targetPath) continue;

      if (item.type === "folder") {
        // For folders, we need to copy all objects with the prefix
        await copyFolder(item.path, `/${normalizedTargetPath}${item.name}/`);
      } else {
        // For files, copy the object to the new key
        await copyFile(item.path, `/${normalizedTargetPath}${item.name}`);
      }
    }
  };

  const copyFile = async (
    sourcePath: string,
    destinationPath: string
  ): Promise<void> => {
    // Remove leading slashes for S3 keys
    const sourceKey = sourcePath.substring(1);
    const destinationKey = destinationPath.substring(1);

    // Copy the object to the new key
    const copyCommand = new CopyObjectCommand({
      Bucket: bucketName,
      CopySource: `${bucketName}/${sourceKey}`,
      Key: destinationKey,
    });

    await s3Client.send(copyCommand);
  };

  const copyFolder = async (
    sourcePath: string,
    destinationPath: string
  ): Promise<void> => {
    // Normalize paths for S3
    const sourcePrefix = sourcePath.substring(1).endsWith("/")
      ? sourcePath.substring(1)
      : sourcePath.substring(1) + "/";
    const destinationPrefix = destinationPath.substring(1).endsWith("/")
      ? destinationPath.substring(1)
      : destinationPath.substring(1) + "/";

    // List all objects in the folder
    // const listCommand = new ListObjectsV2Command({
    //   Bucket: bucketName,
    //   Prefix: sourcePrefix,
    // });

    let isTruncated = true;
    let continuationToken: string | undefined = undefined;

    while (isTruncated) {
      const listParams: any = {
        Bucket: bucketName,
        Prefix: sourcePrefix,
      };

      if (continuationToken) {
        listParams.ContinuationToken = continuationToken;
      }

      const listResponse = await s3Client.send(
        new ListObjectsV2Command(listParams)
      );

      // Copy each object to the new prefix
      for (const object of listResponse.Contents || []) {
        const sourceKey = object.Key!;
        const relativePath = sourceKey.substring(sourcePrefix.length);
        const destinationKey = destinationPrefix + relativePath;

        // Copy the object to the new key
        await s3Client.send(
          new CopyObjectCommand({
            Bucket: bucketName,
            CopySource: `${bucketName}/${sourceKey}`,
            Key: destinationKey,
          })
        );
      }

      isTruncated = !!listResponse.IsTruncated;
      continuationToken = listResponse.NextContinuationToken;
    }
  };

  const generateThumbnail = async (file: FileItem): Promise<string> => {
    // For client-side, we'll use the server API to generate thumbnails
    if (!file.type.startsWith("image/")) {
      return "";
    }

    try {
      const response = await fetch("/api/file-manager/thumbnail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file,
          s3Config: config,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate thumbnail");
      }

      const data = await response.json();
      return data.thumbnailUrl;
    } catch (error) {
      console.error("Error generating thumbnail:", error);
      return "";
    }
  };

  const resizeImage = async (
    file: FileItem,
    width: number,
    height: number,
    quality: number
  ): Promise<void> => {
    // For client-side, we'll use the server API to resize images
    if (!file.type.startsWith("image/")) {
      throw new Error("Not an image file");
    }

    try {
      const response = await fetch("/api/file-manager/resize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file,
          width,
          height,
          quality,
          s3Config: config,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to resize image");
      }
    } catch (error) {
      console.error("Error resizing image:", error);
      throw error;
    }
  };

  const downloadFile = async (file: FileItem): Promise<void> => {
    // For client-side, we'll use the file's URL to trigger a download
    if (file.url) {
      const link = document.createElement("a");
      link.href = file.url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const downloadMultipleFiles = async (items: FileItem[]): Promise<void> => {
    // For multiple files, we'll create a zip file
    const zip = new JSZip();

    // Add files to the zip
    for (const item of items) {
      if (item.type === "folder") {
        // For folders, we need to add all files in the folder
        await addFolderToZip(item, zip);
      } else {
        // For files, add the single file
        await addFileToZip(item, zip);
      }
    }

    // Generate the zip file
    const zipBlob = await zip.generateAsync({ type: "blob" });

    // Trigger download of the zip file
    FileSaver.saveAs(zipBlob, "download.zip");
  };

  const addFileToZip = async (file: FileItem, zip: JSZip): Promise<void> => {
    try {
      const response = await fetch(file.url);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${file.name}`);
      }
      const blob = await response.blob();
      zip.file(file.name, blob);
    } catch (error) {
      console.error(`Error adding ${file.name} to zip:`, error);
    }
  };

  const addFolderToZip = async (
    folder: FileItem,
    zip: JSZip
  ): Promise<void> => {
    // Create a folder in the zip
    const folderZip = zip.folder(folder.name);
    if (!folderZip) return;

    // List all objects in the folder
    const { files, folders } = await listObjects(folder.path);

    // Add all files in the folder
    for (const file of files) {
      try {
        const response = await fetch(file.url);
        if (!response.ok) {
          throw new Error(`Failed to fetch ${file.name}`);
        }
        const blob = await response.blob();
        folderZip.file(file.name, blob);
      } catch (error) {
        console.error(`Error adding ${file.name} to zip:`, error);
      }
    }

    // Recursively add all subfolders
    for (const subfolder of folders) {
      const subfolderItem: FileItem = {
        ...subfolder,
        type: "folder",
        size: 0,
        url: "",
      };
      await addFolderToZip(subfolderItem, folderZip);
    }
  };

  const listAllFolders = async (rootPath: string): Promise<FileItem[]> => {
    const allFolders: FileItem[] = [];

    // Add root folder
    allFolders.push({
      id: "root",
      name: "Root",
      path: "/",
      type: "folder",
      size: 0,
      modified: new Date().toISOString(),
      url: "",
    });

    // Function to recursively list folders
    const listFoldersRecursive = async (path: string) => {
      const { folders } = await listObjects(path);

      for (const folder of folders) {
        allFolders.push({
          ...folder,
          type: "folder",
          size: 0,
          url: "",
        });

        // Recursively list subfolders
        await listFoldersRecursive(folder.path);
      }
    };

    // Start recursive listing from root
    await listFoldersRecursive(rootPath);

    return allFolders;
  };

  const uploadFile = async (
    file: File,
    path: string,
    onProgress: (progress: number) => void
  ): Promise<FileItem> => {
    // Normalize path for S3
    const normalizedPath =
      path === "/"
        ? ""
        : path.substring(1).endsWith("/")
        ? path.substring(1)
        : path.substring(1) + "/";
    const key = `${normalizedPath}${file.name}`;

    // Create a multipart upload
    try {
      // For simplicity in this client-side implementation, we'll use a single PutObject
      // In a real implementation, you might want to use multipart uploads for large files
      const arrayBuffer = await file.arrayBuffer();
      const uploadCommand = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: Buffer.from(arrayBuffer),
        ContentType: file.type,
      });

      // Simulate progress since PutObject doesn't provide progress
      onProgress(50);

      await s3Client.send(uploadCommand);

      // Upload complete
      onProgress(100);

      // Get a signed URL for the uploaded file
      const url = await getSignedUrlForObject(key);

      // Return the file item
      return {
        id: `file-${key}`,
        name: file.name,
        path: `/${key}`,
        type: file.type,
        size: file.size,
        modified: new Date().toISOString(),
        url,
      };
    } catch (error) {
      console.error("Error uploading file:", error);
      throw error;
    }
  };

  // Helper function to determine file type from name
  const getFileType = (fileName: string): string => {
    const extension = fileName.split(".").pop()?.toLowerCase() || "";

    const mimeTypes: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
      pdf: "application/pdf",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ppt: "application/vnd.ms-powerpoint",
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      txt: "text/plain",
      csv: "text/csv",
      html: "text/html",
      css: "text/css",
      js: "application/javascript",
      json: "application/json",
      xml: "application/xml",
      zip: "application/zip",
      rar: "application/x-rar-compressed",
      "7z": "application/x-7z-compressed",
      tar: "application/x-tar",
      gz: "application/gzip",
      mp3: "audio/mpeg",
      wav: "audio/wav",
      mp4: "video/mp4",
      webm: "video/webm",
      avi: "video/x-msvideo",
      mov: "video/quicktime",
      mkv: "video/x-matroska",
    };

    return mimeTypes[extension] || "application/octet-stream";
  };

  const editImage = async (
    file: FileItem,
    operations: any[],
    saveOptions: any
  ): Promise<void> => {
    try {
      // For S3, we need to:
      // 1. Download the file
      // 2. Process it client-side using sharp (but sharp only works server-side)
      // 3. Upload it back
      
      // Since we're in a client component and sharp only works server-side,
      // we'll need to either:
      // A) Create a server action for S3 image editing
      // B) Download, process in canvas, re-upload
      
      // For now, let's implement option B using canvas (client-side only)
      // This matches the client-side editing we already have in ImageEditor
      
      console.warn("S3 editImage: Client-side canvas processing only. For server-side processing with sharp, use local adapter.");
      
      // Download the image
      const response = await fetch(file.url);
      const blob = await response.blob();
      
      // Create image element to get dimensions
      const imageBitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) throw new Error('Failed to get canvas context');
      
      let width = imageBitmap.width;
      let height = imageBitmap.height;
      let sourceX = 0, sourceY = 0, sourceWidth = width, sourceHeight = height;
      
      // Apply operations
      for (const op of operations) {
        if (op.type === 'crop') {
          sourceX = op.x;
          sourceY = op.y;
          sourceWidth = op.width;
          sourceHeight = op.height;
          width = op.width;
          height = op.height;
        } else if (op.type === 'resize') {
          width = op.width;
          height = op.height;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      // Draw the processed image
      ctx.drawImage(imageBitmap, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
      
      // Convert to blob
      const processedBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create blob'));
        }, file.type || 'image/png', (saveOptions.quality || 90) / 100);
      });
      
      // Determine the key for upload
      let uploadKey = file.path.startsWith('/') ? file.path.slice(1) : file.path;
      
      if (!saveOptions.overwrite && saveOptions.newFilename) {
        const dir = uploadKey.substring(0, uploadKey.lastIndexOf('/') + 1);
        uploadKey = dir + saveOptions.newFilename;
      }
      
      // Upload back to S3
      const uploadCommand = new PutObjectCommand({
        Bucket: bucketName,
        Key: uploadKey,
        Body: processedBlob,
        ContentType: file.type,
      });
      
      await s3Client.send(uploadCommand);
      
      console.log('Image edited and uploaded successfully to S3');
    } catch (error) {
      console.error('Error editing image in S3:', error);
      throw new Error('Failed to edit image');
    }
  };

  return {
    listObjects,
    createFolder,
    deleteObjects,
    renameObject,
    moveObjects,
    copyObjects,
    generateThumbnail,
    resizeImage,
    editImage,
    downloadFile,
    downloadMultipleFiles,
    listAllFolders,
    uploadFile,
    // Trash operations
    moveToTrash: async (items: FileItem[]) => {
      for (const item of items) {
        try {
          // Copy to .trash/ with timestamp
          const timestamp = Date.now();
          const trashKey = `.trash/${timestamp}-${item.name}`;
          
          const itemKey = item.path.startsWith('/') ? item.path.slice(1) : item.path;
          
          await s3Client.send(new CopyObjectCommand({
            Bucket: bucketName,
            CopySource: `${bucketName}/${itemKey}`,
            Key: trashKey,
          }));
          
          // Delete original
          await s3Client.send(new DeleteObjectCommand({
            Bucket: bucketName,
            Key: itemKey,
          }));
          
          console.log(`Moved ${item.name} to trash`);
        } catch (error) {
          console.error('Error moving to trash:', error);
          throw new Error('Failed to move to trash');
        }
      }
    },
    restoreFromTrash: async (items: FileItem[]) => {
      console.warn('Restore from trash not fully implemented for S3. Manual restoration required.');
      // Would need to track original paths in metadata or database
      throw new Error('Restore not implemented for S3 adapter');
    },
    permanentlyDelete: async (items: FileItem[]) => {
      for (const item of items) {
        const key = item.path.startsWith('/') ? item.path.slice(1) : item.path;
        await s3Client.send(new DeleteObjectCommand({
          Bucket: bucketName,
          Key: key,
        }));
      }
    },
    listTrashedItems: async () => {
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: '.trash/',
      });
      
      const response = await s3Client.send(command);
      const files: FileItem[] = [];
      
      if (response.Contents) {
        for (const object of response.Contents) {
          if (object.Key && object.Size !== undefined) {
            const url = await getSignedUrlForObject(object.Key);
            files.push({
              id: object.Key,
              name: object.Key.replace('.trash/', ''),
              path: `/${object.Key}`,
              type: getFileType(object.Key),
              size: object.Size,
              modified: object.LastModified?.toISOString() || new Date().toISOString(),
              url,
            });
          }
        }
      }
      
      return { files, folders: [] };
    },
    emptyTrash: async () => {
      // List all objects in .trash/
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: '.trash/',
      });
      
      const response = await s3Client.send(command);
      
      if (response.Contents) {
        for (const object of response.Contents) {
          if (object.Key) {
            await s3Client.send(new DeleteObjectCommand({
              Bucket: bucketName,
              Key: object.Key,
            }));
          }
        }
      }
    },
  };
}
