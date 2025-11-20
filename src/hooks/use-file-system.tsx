"use client"

import { useState, useEffect, useCallback } from "react"
import { useS3 } from "./use-s3"
import type { S3Config } from "@/components/file-manager"
import type { FileItem } from "@/components/file-manager"

interface FolderItem {
  id: string
  name: string
  path: string
  modified: string
}

interface UseFileSystemProps {
  storageType: "s3" | "r2" | "minio" | "local" | "custom"
  s3Config?: S3Config
  customAdapter?: any
  path: string
  fileTypes?: string[]
}

export function useFileSystem({ storageType, s3Config, customAdapter, path, fileTypes }: UseFileSystemProps) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const s3 = useS3(storageType, s3Config)

  useEffect(() => {
    loadFiles()
  }, [path, storageType, s3Config])

  const loadFiles = async () => {
    setIsLoading(true)
    setError(null)

    try {
      let result: { files: FileItem[]; folders: FolderItem[] }

      if (["s3", "r2", "minio"].includes(storageType)) {
        result = await s3.listObjects(path, fileTypes)
      } else if (storageType === "local") {
        // Implement local storage adapter
        result = { files: [], folders: [] }
      } else if (storageType === "custom" && customAdapter) {
        result = await customAdapter.listObjects(path, fileTypes)
      } else {
        throw new Error("Invalid storage type or missing adapter")
      }

      // Generate thumbnails for image files
      const filesWithThumbnails = await Promise.all(
        result.files.map(async (file) => {
          if (file.type.startsWith("image/")) {
            try {
              const thumbnail = await s3.generateThumbnail(file)
              return { ...file, thumbnailUrl: thumbnail }
            } catch (error) {
              console.error("Failed to generate thumbnail:", error)
              return file
            }
          }
          return file
        }),
      )

      setFiles(filesWithThumbnails)
      setFolders(result.folders)
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Unknown error"))
    } finally {
      setIsLoading(false)
    }
  }

  const createFolder = async (parentPath: string, folderName: string) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.createFolder(parentPath, folderName)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.createFolder(parentPath, folderName)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const deleteItems = async (items: FileItem[]) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.deleteObjects(items)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.deleteObjects(items)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const renameItem = async (item: FileItem, newName: string) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.renameObject(item, newName)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.renameObject(item, newName)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const moveItems = async (items: FileItem[], targetPath: string) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.moveObjects(items, targetPath)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.moveObjects(items, targetPath)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const copyItems = async (items: FileItem[], targetPath: string) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.copyObjects(items, targetPath)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.copyObjects(items, targetPath)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const resizeImage = async (file: FileItem, width: number, height: number, quality: number) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.resizeImage(file, width, height, quality)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.resizeImage(file, width, height, quality)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const downloadFile = async (file: FileItem) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.downloadFile(file)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.downloadFile(file)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const downloadMultipleFiles = async (items: FileItem[]) => {
    if (["s3", "r2", "minio"].includes(storageType)) {
      return s3.downloadMultipleFiles(items)
    } else if (storageType === "local") {
      // Implement local storage adapter
      throw new Error("Local storage not implemented")
    } else if (storageType === "custom" && customAdapter) {
      return customAdapter.downloadMultipleFiles(items)
    } else {
      throw new Error("Invalid storage type or missing adapter")
    }
  }

  const listAllFolders = useCallback(
    async (rootPath: string) => {
      if (["s3", "r2", "minio"].includes(storageType)) {
        return s3.listAllFolders()
      } else if (storageType === "local") {
        // Implement local storage adapter
        throw new Error("Local storage not implemented")
      } else if (storageType === "custom" && customAdapter) {
        return customAdapter.listAllFolders(rootPath)
      } else {
        throw new Error("Invalid storage type or missing adapter")
      }
    },
    [storageType, s3, customAdapter],
  )

  const refresh = () => {
    loadFiles()
  }

  return {
    files,
    folders,
    isLoading,
    error,
    refresh,
    createFolder,
    deleteItems,
    renameItem,
    moveItems,
    copyItems,
    resizeImage,
    downloadFile,
    downloadMultipleFiles,
    listAllFolders,
  }
}

