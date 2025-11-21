"use client"

import { v4 as uuidv4 } from "uuid"
import type { StorageAdapter, FileItem, FolderItem } from "../types/file-manager/file-manager-types"

// Mock data for file manager preview
const mockFiles: Record<string, FileItem[]> = {
  "/": [
    {
      id: "1",
      name: "document.pdf",
      path: "/document.pdf",
      type: "application/pdf",
      size: 1024 * 1024 * 2.5, // 2.5MB
      modified: new Date("2023-01-15").toISOString(),
      url: "https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf",
    },
    {
      id: "2",
      name: "image.jpg",
      path: "/image.jpg",
      type: "image/jpeg",
      size: 1024 * 512, // 512KB
      modified: new Date("2023-02-20").toISOString(),
      url: "https://images.unsplash.com/photo-1682687982501-1e58ab814714",
      thumbnailUrl: "https://images.unsplash.com/photo-1682687982501-1e58ab814714?w=200&h=200&fit=crop",
    },
    {
      id: "3",
      name: "song.mp3",
      path: "/song.mp3",
      type: "audio/mpeg",
      size: 1024 * 1024 * 5, // 5MB
      modified: new Date("2023-03-10").toISOString(),
      url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    },
  ],
  "/documents/": [
    {
      id: "4",
      name: "report.docx",
      path: "/documents/report.docx",
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: 1024 * 1024 * 1.2, // 1.2MB
      modified: new Date("2023-04-05").toISOString(),
      url: "https://file-examples.com/storage/fe5947fd2362fc197a19c8e/2017/02/file-sample_100kB.docx",
    },
  ],
  "/images/": [
    {
      id: "6",
      name: "photo1.png",
      path: "/images/photo1.png",
      type: "image/png",
      size: 1024 * 1024 * 1.8, // 1.8MB
      modified: new Date("2023-05-01").toISOString(),
      url: "https://images.unsplash.com/photo-1706464773790-c985d127fdc5",
      thumbnailUrl: "https://images.unsplash.com/photo-1706464773790-c985d127fdc5?w=200&h=200&fit=crop",
    },
  ],
}

const mockFolders: Record<string, FolderItem[]> = {
  "/": [
    {
      id: "folder1",
      name: "documents",
      path: "/documents/",
      modified: new Date("2023-01-01").toISOString(),
    },
    {
      id: "folder2",
      name: "images",
      path: "/images/",
      modified: new Date("2023-01-02").toISOString(),
    },
  ],
  "/documents/": [],
  "/images/": [],
}

export function createMockAdapter(): StorageAdapter {
  const listObjects = async (
    path: string,
    fileTypes?: string[],
  ): Promise<{ files: FileItem[]; folders: FolderItem[] }> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Normalize path
    const normalizedPath = path.endsWith("/") ? path : `${path}/`

    // Get files and folders from mock data
    let files = mockFiles[normalizedPath] || []
    const folders = mockFolders[normalizedPath] || []

    // Filter by file types if specified
    if (fileTypes && fileTypes.length > 0) {
      files = files.filter((file) => fileTypes.includes(file.type))
    }

    return { files, folders }
  }

  const createFolder = async (parentPath: string, folderName: string): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Normalize path
    const normalizedPath = parentPath.endsWith("/") ? parentPath : `${parentPath}/`
    const newFolderPath = `${normalizedPath}${folderName}/`

    // Create folder in mock data
    const newFolder: FolderItem = {
      id: `folder${uuidv4()}`,
      name: folderName,
      path: newFolderPath,
      modified: new Date().toISOString(),
    }

    if (!mockFolders[normalizedPath]) {
      mockFolders[normalizedPath] = []
    }

    mockFolders[normalizedPath].push(newFolder)
    mockFolders[newFolderPath] = []
    mockFiles[newFolderPath] = []
  }

  const deleteObjects = async (items: FileItem[]): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Delete items from mock data
    for (const item of items) {
      const parentPath = item.path.substring(0, item.path.lastIndexOf("/") + 1)

      if (item.type === "folder") {
        // Delete folder
        if (mockFolders[parentPath]) {
          mockFolders[parentPath] = mockFolders[parentPath].filter((f) => f.id !== item.id)
        }

        // Also delete folder contents
        delete mockFolders[item.path]
        delete mockFiles[item.path]
      } else {
        // Delete file
        if (mockFiles[parentPath]) {
          mockFiles[parentPath] = mockFiles[parentPath].filter((f) => f.id !== item.id)
        }
      }
    }
  }

  const renameObject = async (item: FileItem, newName: string): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    const parentPath = item.path.substring(0, item.path.lastIndexOf("/") + 1)

    if (item.type === "folder") {
      // Rename folder
      if (mockFolders[parentPath]) {
        const folder = mockFolders[parentPath].find((f) => f.id === item.id)
        if (folder) {
          const oldPath = folder.path
          const newPath = `${parentPath}${newName}/`

          folder.name = newName
          folder.path = newPath

          // Update folder contents path
          if (mockFolders[oldPath]) {
            mockFolders[newPath] = mockFolders[oldPath]
            delete mockFolders[oldPath]
          }

          if (mockFiles[oldPath]) {
            mockFiles[newPath] = mockFiles[oldPath]
            delete mockFiles[oldPath]
          }
        }
      }
    } else {
      // Rename file
      if (mockFiles[parentPath]) {
        const file = mockFiles[parentPath].find((f) => f.id === item.id)
        if (file) {
          const extension = file.name.includes(".") ? file.name.substring(file.name.lastIndexOf(".")) : ""
          const newNameWithExt = newName.includes(".") ? newName : `${newName}${extension}`

          file.name = newNameWithExt
          file.path = `${parentPath}${newNameWithExt}`
          file.modified = new Date().toISOString()
        }
      }
    }
  }

  const moveObjects = async (items: FileItem[], targetPath: string): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Normalize target path
    const normalizedTargetPath = targetPath.endsWith("/") ? targetPath : `${targetPath}/`

    // Move items to target folder
    for (const item of items) {
      const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1)

      // Skip if trying to move to the same folder
      if (sourcePath === normalizedTargetPath) continue

      if (item.type === "folder") {
        // Move folder
        if (mockFolders[sourcePath]) {
          const folder = mockFolders[sourcePath].find((f) => f.id === item.id)
          if (folder) {
            const oldPath = folder.path
            const newPath = `${normalizedTargetPath}${folder.name}/`

            // Remove from source
            mockFolders[sourcePath] = mockFolders[sourcePath].filter((f) => f.id !== item.id)

            // Add to target
            if (!mockFolders[normalizedTargetPath]) {
              mockFolders[normalizedTargetPath] = []
            }

            folder.path = newPath
            mockFolders[normalizedTargetPath].push(folder)

            // Move folder contents
            if (mockFolders[oldPath]) {
              mockFolders[newPath] = mockFolders[oldPath]
              delete mockFolders[oldPath]
            }

            if (mockFiles[oldPath]) {
              mockFiles[newPath] = mockFiles[oldPath]
              delete mockFiles[oldPath]
            }
          }
        }
      } else {
        // Move file
        if (mockFiles[sourcePath]) {
          const file = mockFiles[sourcePath].find((f) => f.id === item.id)
          if (file) {
            // Remove from source
            mockFiles[sourcePath] = mockFiles[sourcePath].filter((f) => f.id !== item.id)

            // Add to target
            if (!mockFiles[normalizedTargetPath]) {
              mockFiles[normalizedTargetPath] = []
            }

            file.path = `${normalizedTargetPath}${file.name}`
            file.modified = new Date().toISOString()

            mockFiles[normalizedTargetPath].push(file)
          }
        }
      }
    }
  }

  const copyObjects = async (items: FileItem[], targetPath: string): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Normalize target path
    const normalizedTargetPath = targetPath.endsWith("/") ? targetPath : `${targetPath}/`

    // Copy items to target folder
    for (const item of items) {
      const sourcePath = item.path.substring(0, item.path.lastIndexOf("/") + 1)

      // Skip if trying to copy to the same folder
      if (sourcePath === normalizedTargetPath) continue

      if (item.type === "folder") {
        // Copy folder
        if (mockFolders[sourcePath]) {
          const folder = mockFolders[sourcePath].find((f) => f.id === item.id)
          if (folder) {
            const oldPath = folder.path
            const newPath = `${normalizedTargetPath}${folder.name}/`

            // Create new folder in target
            const newFolder: FolderItem = {
              id: `folder${uuidv4()}`,
              name: folder.name,
              path: newPath,
              modified: new Date().toISOString(),
            }

            if (!mockFolders[normalizedTargetPath]) {
              mockFolders[normalizedTargetPath] = []
            }

            mockFolders[normalizedTargetPath].push(newFolder)
            mockFolders[newPath] = []
            mockFiles[newPath] = []

            // Copy folder contents
            if (mockFiles[oldPath]) {
              mockFiles[newPath] = mockFiles[oldPath].map((file) => ({
                ...file,
                id: uuidv4(),
                path: `${newPath}${file.name}`,
                modified: new Date().toISOString(),
              }))
            }
          }
        }
      } else {
        // Copy file
        if (mockFiles[sourcePath]) {
          const file = mockFiles[sourcePath].find((f) => f.id === item.id)
          if (file) {
            // Create new file in target
            if (!mockFiles[normalizedTargetPath]) {
              mockFiles[normalizedTargetPath] = []
            }

            const newFile: FileItem = {
              ...file,
              id: uuidv4(),
              path: `${normalizedTargetPath}${file.name}`,
              modified: new Date().toISOString(),
            }

            mockFiles[normalizedTargetPath].push(newFile)
          }
        }
      }
    }
  }

  const generateThumbnail = async (file: FileItem): Promise<string> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // For mock data, just return a fake thumbnail URL
    if (file.thumbnailUrl) {
      return file.thumbnailUrl
    }

    // For images, generate a thumbnail URL
    if (file.type.startsWith("image/") && file.url) {
      return `${file.url}?w=200&h=200&fit=crop`
    }

    return ""
  }

  const resizeImage = async (file: FileItem, width: number, height: number, quality: number): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // For mock data, just update the file size based on the new dimensions
    const parentPath = file.path.substring(0, file.path.lastIndexOf("/") + 1)
    if (mockFiles[parentPath]) {
      const mockFile = mockFiles[parentPath].find((f) => f.id === file.id)
      if (mockFile) {
        // Calculate new file size based on dimensions and quality
        const originalWidth = 1000 // Assume original width
        const originalHeight = 800 // Assume original height
        const originalSize = mockFile.size || 0

        const resizeRatio = (width * height) / (originalWidth * originalHeight)
        const qualityRatio = quality / 100

        mockFile.size = Math.round(originalSize * resizeRatio * qualityRatio)
        mockFile.modified = new Date().toISOString()
      }
    }
  }

  const downloadFile = async (file: FileItem): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // For mock data, just open the URL in a new tab
    if (file.url) {
      window.open(file.url, "_blank")
    }
  }

  const downloadMultipleFiles = async (items: FileItem[]): Promise<void> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // For mock data, just open the first file's URL in a new tab
    const fileToDownload = items.find((item) => item.type === "file" && item.url)
    if (fileToDownload && fileToDownload.url) {
      window.open(fileToDownload.url, "_blank")
    }
  }

  const listAllFolders = async (): Promise<FileItem[]> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Collect all folders from the mock data
    const allFolders: FileItem[] = []

    // Add root folder
    allFolders.push({
      id: "root",
      name: "Root",
      path: "/",
      type: "folder",
      size: 0,
      modified: new Date().toISOString(),
      url: "",
    })

    // Collect all folders from mock data
    for (const path in mockFolders) {
      for (const folder of mockFolders[path]) {
        allFolders.push({
          ...folder,
          type: "folder",
          size: 0,
          url: "",
        })
      }
    }

    return allFolders
  }

  const uploadFile = async (file: File, path: string, onProgress: (progress: number) => void): Promise<FileItem> => {
    // Simulate upload with progress
    const totalChunks = 10

    for (let i = 1; i <= totalChunks; i++) {
      // Simulate chunk upload
      await new Promise((resolve) => setTimeout(resolve, 300))

      // Update progress
      onProgress(Math.round((i / totalChunks) * 100))
    }

    // Add file to mock data
    const normalizedPath = path.endsWith("/") ? path : `${path}/`

    if (!mockFiles[normalizedPath]) {
      mockFiles[normalizedPath] = []
    }

    const newFile: FileItem = {
      id: uuidv4(),
      name: file.name,
      path: `${normalizedPath}${file.name}`,
      type: file.type || "application/octet-stream",
      size: file.size,
      modified: new Date().toISOString(),
      url: URL.createObjectURL(file),
    }

    // Generate thumbnail for image files
    if (file.type.startsWith("image/")) {
      newFile.thumbnailUrl = URL.createObjectURL(file)
    }

    mockFiles[normalizedPath].push(newFile)

    return newFile
  }

  return {
    listObjects,
    createFolder,
    deleteObjects,
    renameObject,
    moveObjects,
    copyObjects,
    generateThumbnail,
    resizeImage,
    editImage: async (file: FileItem, operations: any[], saveOptions: any) => {
      console.log("Edit image", file, operations, saveOptions);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    },
    downloadFile,
    downloadMultipleFiles,
    listAllFolders,
    uploadFile,
    // Trash operations
    moveToTrash: async (items: FileItem[]) => {
      console.log("Mock: Move to trash", items);
      for (const item of items) {
        // Simulate moving to trash
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    },
    restoreFromTrash: async (items: FileItem[]) => {
      console.log("Mock: Restore from trash", items);
      for (const item of items) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    },
    permanentlyDelete: async (items: FileItem[]) => {
      console.log("Mock: Permanently delete", items);
      for (const item of items) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    },
    listTrashedItems: async () => {
      console.log("Mock: List trashed items");
      return { files: [], folders: [] };
    },
    emptyTrash: async () => {
      console.log("Mock: Empty trash");
      await new Promise((resolve) => setTimeout(resolve, 500));
    },
  }
}

