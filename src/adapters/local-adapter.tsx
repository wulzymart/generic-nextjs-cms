"use client";

import {
  StorageAdapter,
  FileItem,
  FolderItem,
  ImageOperation,
  SaveOptions,
} from "../types/file-manager/file-manager-types";
import {
  listFiles,
  createFolder,
  deleteFile,
  deleteFolder,
  renameFile,
  moveFile,
  copyFile,
  uploadFile,
} from "@/server/actions/file-manager";

export function createLocalAdapter(): StorageAdapter {
  const listObjects = async (
    path: string,
    fileTypes?: string[]
  ): Promise<{ files: FileItem[]; folders: FolderItem[] }> => {
    const result = await listFiles(path);
    
    let filteredFiles = result.files;
    if (fileTypes && fileTypes.length > 0) {
      filteredFiles = result.files.filter((file) =>
        fileTypes.includes(file.type)
      );
    }
    
    return { files: filteredFiles, folders: result.folders };
  };

  const createFolderAdapter = async (
    parentPath: string,
    folderName: string
  ): Promise<void> => {
    await createFolder(parentPath, folderName);
  };

  const deleteObjects = async (items: FileItem[]): Promise<void> => {
    const doubleCheck = confirm("Are you sure you want to delete these items?");
    if (!doubleCheck) {
      return;
    }

    for (const item of items) {
      if (item.type === "folder") {
        await deleteFolder(item.path);
      } else {
        await deleteFile(item.path);
      }
    }
  };

  const renameObject = async (
    item: FileItem,
    newName: string
  ): Promise<void> => {
    await renameFile(item.path, newName);
  };

  const moveObjects = async (
    items: FileItem[],
    targetPath: string
  ): Promise<void> => {
    for (const item of items) {
      await moveFile(item.path, targetPath);
    }
  };

  const copyObjects = async (
    items: FileItem[],
    targetPath: string
  ): Promise<void> => {
    for (const item of items) {
      await copyFile(item.path, targetPath);
    }
  };

  const generateThumbnail = async (file: FileItem): Promise<string> => {
    // For local storage, the URL is direct, so we can use it as thumbnail
    // If we wanted real thumbnails, we'd need a server-side resizing endpoint
    if (file.type.startsWith("image/")) {
      return file.url;
    }
    return "";
  };

  const resizeImage = async (
    file: FileItem,
    width: number,
    height: number,
    quality: number
  ): Promise<void> => {
    // Not implemented for local adapter yet
    console.warn("Resize not implemented for local adapter");
  };

  const editImage = async (
    file: FileItem,
    operations: ImageOperation[],
    saveOptions: SaveOptions
  ): Promise<void> => {
    // @ts-ignore - we know this action exists now
    const { editImage } = await import("@/server/actions/file-manager");
    await editImage(file.path, operations, saveOptions);
  };

  const downloadFile = async (file: FileItem): Promise<void> => {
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
    // Not implemented for local adapter yet
    console.warn("Download multiple not implemented for local adapter");
    // Could implement using JSZip similar to S3 adapter if needed
  };

  const listAllFolders = async (rootPath: string): Promise<FileItem[]> => {
    // Recursive listing is a bit heavy, for now let's just return root
    // Or we could implement a recursive server action
    // For simplicity, we'll just list the current level's folders
    // A real implementation would need a recursive server action
    const { folders } = await listFiles(rootPath);
    
    return folders.map(f => ({
      id: f.id,
      name: f.name,
      path: f.path,
      type: "folder",
      size: 0,
      modified: f.modified,
      url: "",
    }));
  };

  const uploadFileAdapter = async (
    file: File,
    path: string,
    onProgress: (progress: number) => void
  ): Promise<FileItem> => {
    const formData = new FormData();
    formData.append("file", file);
    
    // Simulate progress
    onProgress(10);
    
    const result = await uploadFile(formData, path);
    
    onProgress(100);
    return result;
  };

  return {
    listObjects,
    createFolder: createFolderAdapter,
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
    uploadFile: uploadFileAdapter,
    // Trash operations
    moveToTrash: async (items: FileItem[]) => {
      const { moveToTrash: moveToTrashAction } = await import("@/server/actions/file-manager");
      for (const item of items) {
        await moveToTrashAction(item.path);
      }
    },
    restoreFromTrash: async (items: FileItem[]) => {
      const { restoreFromTrash: restoreAction } = await import("@/server/actions/file-manager");
      for (const item of items) {
        await restoreAction(item.path);
      }
    },
    permanentlyDelete: async (items: FileItem[]) => {
      const { permanentlyDelete: deleteAction } = await import("@/server/actions/file-manager");
      for (const item of items) {
        await deleteAction(item.path);
      }
    },
    listTrashedItems: async () => {
      const { listTrashedItems: listAction } = await import("@/server/actions/file-manager");
      return await listAction();
    },
    emptyTrash: async () => {
      const { emptyTrash: emptyAction } = await import("@/server/actions/file-manager");
      await emptyAction();
    },
  };
}

export const localAdapter = createLocalAdapter();
