"use client"

import { useMemo } from "react"
import { v4 as uuidv4 } from "uuid"
import type { S3Config } from "@/components/file-manager"
import type { FileItem } from "@/components/file-manager"
import JSZip from "jszip"
import FileSaver from "file-saver"

// Define FolderItem type
interface FolderItem {
  id: string
  name: string
  path: string
  modified: string
}

// Update the mockFiles object to include more file types for testing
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
    {
      id: "8",
      name: "sample-video.mp4",
      path: "/sample-video.mp4",
      type: "video/mp4",
      size: 1024 * 1024 * 10, // 10MB
      modified: new Date("2023-06-05").toISOString(),
      url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    },
    {
      id: "9",
      name: "readme.txt",
      path: "/readme.txt",
      type: "text/plain",
      size: 1024 * 2, // 2KB
      modified: new Date("2023-06-10").toISOString(),
      url: "https://raw.githubusercontent.com/vercel/next.js/canary/README.md",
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
    {
      id: "5",
      name: "presentation.pptx",
      path: "/documents/presentation.pptx",
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      size: 1024 * 1024 * 3.7, // 3.7MB
      modified: new Date("2023-04-12").toISOString(),
      url: "https://file-examples.com/storage/fe5947fd2362fc197a19c8e/2017/08/file_example_PPT_250kB.ppt",
    },
    {
      id: "10",
      name: "spreadsheet.xlsx",
      path: "/documents/spreadsheet.xlsx",
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      size: 1024 * 1024 * 1.5, // 1.5MB
      modified: new Date("2023-06-15").toISOString(),
      url: "https://file-examples.com/storage/fe5947fd2362fc197a19c8e/2017/02/file_example_XLSX_10.xlsx",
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
    {
      id: "7",
      name: "photo2.jpg",
      path: "/images/photo2.jpg",
      type: "image/jpeg",
      size: 1024 * 768, // 768KB
      modified: new Date("2023-05-15").toISOString(),
      url: "https://images.unsplash.com/photo-1706465451986-12efd6be5ba6",
      thumbnailUrl: "https://images.unsplash.com/photo-1706465451986-12efd6be5ba6?w=200&h=200&fit=crop",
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

export function useS3(storageType: "s3" | "r2" | "minio" | string = "s3", s3Config?: S3Config) {
  // In a real implementation, this would connect to AWS SDK or S3-compatible client

  // Configure S3 client based on storage type and config
  const s3Client = useMemo(() => {
    // In a real implementation, this would return an S3 client configured for the specific service
    // For example:

    if (!s3Config) {
      return null // Mock client will be used
    }

    switch (storageType) {
      case "s3":
        // AWS S3 configuration
        return {
          type: "aws",
          config: {
            region: s3Config.region || "us-east-1",
            credentials: s3Config.credentials,
            endpoint: s3Config.endpoint,
            forcePathStyle: s3Config.forcePathStyle,
            bucketName: s3Config.bucketName,
          },
        }
      case "r2":
        // Cloudflare R2 configuration
        return {
          type: "r2",
          config: {
            accountId: s3Config.credentials?.accessKeyId,
            accessKeyId: s3Config.credentials?.accessKeyId,
            secretAccessKey: s3Config.credentials?.secretAccessKey,
            endpoint: s3Config.endpoint || `https://${s3Config.credentials?.accessKeyId}.r2.cloudflarestorage.com`,
            bucketName: s3Config.bucketName,
          },
        }
      case "minio":
        // MinIO configuration
        return {
          type: "minio",
          config: {
            endpoint: s3Config.endpoint || "localhost",
            useSSL: s3Config.endpoint?.startsWith("https") || false,
            accessKey: s3Config.credentials?.accessKeyId,
            secretKey: s3Config.credentials?.secretAccessKey,
            bucketName: s3Config.bucketName,
          },
        }
      default:
        return null // Mock client will be used
    }
  }, [storageType, s3Config])

  const listObjects = async (
    path: string,
    fileTypes?: string[],
  ): Promise<{ files: FileItem[]; folders: FolderItem[] }> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to list objects
      // For now, we'll continue using the mock data
      console.log(`Using ${s3Client.type} client to list objects in ${s3Client.config.bucketName}`)
    }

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
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to create a folder
      console.log(`Using ${s3Client.type} client to create folder ${folderName} in ${s3Client.config.bucketName}`)
    }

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
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to delete objects
      console.log(`Using ${s3Client.type} client to delete objects in ${s3Client.config.bucketName}`)
    }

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
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to rename objects
      console.log(`Using ${s3Client.type} client to rename object in ${s3Client.config.bucketName}`)
    }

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
          file.url = `https://example.com${file.path}`

          // Update thumbnail URL if it exists
          if (file.thumbnailUrl) {
            file.thumbnailUrl = `https://example.com${parentPath}${newName}_thumb${extension}`
          }
        }
      }
    }
  }

  const moveObjects = async (items: FileItem[], targetPath: string): Promise<void> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to move objects
      console.log(`Using ${s3Client.type} client to move objects in ${s3Client.config.bucketName}`)
    }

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
            file.url = `https://example.com${file.path}`

            // Update thumbnail URL if it exists
            if (file.thumbnailUrl) {
              const extension = file.name.includes(".") ? file.name.substring(file.name.lastIndexOf(".")) : ""
              const baseName = file.name.substring(0, file.name.lastIndexOf("."))
              file.thumbnailUrl = `https://example.com${normalizedTargetPath}${baseName}_thumb${extension}`
            }

            mockFiles[normalizedTargetPath].push(file)
          }
        }
      }
    }
  }

  const copyObjects = async (items: FileItem[], targetPath: string): Promise<void> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use the S3 client to copy objects
      console.log(`Using ${s3Client.type} client to copy objects in ${s3Client.config.bucketName}`)
    }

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

            // Copy folder contents recursively
            if (mockFiles[oldPath]) {
              mockFiles[newPath] = mockFiles[oldPath].map((file) => ({
                ...file,
                id: uuidv4(),
                path: `${newPath}${file.name}`,
                url: `https://example.com${newPath}${file.name}`,
                thumbnailUrl: file.thumbnailUrl
                  ? `https://example.com${newPath}${file.name.substring(0, file.name.lastIndexOf("."))}_thumb${file.name.substring(file.name.lastIndexOf("."))}`
                  : undefined,
              }))
            }

            // Copy subfolders recursively
            if (mockFolders[oldPath]) {
              // This is a simplified version - in a real implementation, you would need to recursively copy all subfolders and their contents
              mockFolders[newPath] = mockFolders[oldPath].map((subfolder) => ({
                ...subfolder,
                id: `folder${uuidv4()}`,
                path: `${newPath}${subfolder.name}/`,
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
              url: `https://example.com${normalizedTargetPath}${file.name}`,
              modified: new Date().toISOString(),
            }

            // Update thumbnail URL if it exists
            if (file.thumbnailUrl) {
              const extension = file.name.includes(".") ? file.name.substring(file.name.lastIndexOf(".")) : ""
              const baseName = file.name.substring(0, file.name.lastIndexOf("."))
              newFile.thumbnailUrl = `https://example.com${normalizedTargetPath}${baseName}_thumb${extension}`
            }

            mockFiles[normalizedTargetPath].push(newFile)
          }
        }
      }
    }
  }

  const generateThumbnail = async (file: FileItem): Promise<string> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use Sharp to generate a thumbnail and upload it to S3
      console.log(
        `Using ${s3Client.type} client to generate thumbnail for ${file.name} in ${s3Client.config.bucketName}`,
      )

      // In a real implementation with server-side code:
      /*
      // 1. Download the file from S3
      const { Body } = await s3Client.getObject({
        Bucket: s3Client.config.bucketName,
        Key: file.path.substring(1) // Remove leading slash
      }).promise();
      
      // 2. Use Sharp to resize the image
      const resizedImageBuffer = await sharp(Body)
        .resize(200, 200, { fit: 'inside', withoutEnlargement: true })
        .toBuffer();
      
      // 3. Upload the thumbnail to S3
      const extension = file.name.includes('.') ? file.name.substring(file.name.lastIndexOf('.')) : '';
      const baseName = file.name.substring(0, file.name.lastIndexOf('.'));
      const thumbnailKey = `${file.path.substring(0, file.path.lastIndexOf('/') + 1)}${baseName}_thumb${extension}`;
      
      await s3Client.putObject({
        Bucket: s3Client.config.bucketName,
        Key: thumbnailKey.substring(1), // Remove leading slash
        Body: resizedImageBuffer,
        ContentType: file.type
      }).promise();
      
      // 4. Return the thumbnail URL
      return `https://${s3Client.config.bucketName}.s3.amazonaws.com/${thumbnailKey.substring(1)}`;
      */
    }

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // For mock data, just return a fake thumbnail URL
    if (file.thumbnailUrl) {
      return file.thumbnailUrl
    }

    const extension = file.name.includes(".") ? file.name.substring(file.name.lastIndexOf(".")) : ""
    const baseName = file.name.substring(0, file.name.lastIndexOf("."))
    const thumbnailUrl = `https://example.com${file.path.substring(0, file.path.lastIndexOf("/") + 1)}${baseName}_thumb${extension}`

    // Update the file in mock data
    const parentPath = file.path.substring(0, file.path.lastIndexOf("/") + 1)
    if (mockFiles[parentPath]) {
      const mockFile = mockFiles[parentPath].find((f) => f.id === file.id)
      if (mockFile) {
        mockFile.thumbnailUrl = thumbnailUrl
      }
    }

    return thumbnailUrl
  }

  const resizeImage = async (file: FileItem, width: number, height: number, quality: number): Promise<void> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would use Sharp to resize the image and upload it back to S3
      console.log(
        `Using ${s3Client.type} client to resize image ${file.name} to ${width}x${height} with quality ${quality}% in ${s3Client.config.bucketName}`,
      )

      // In a real implementation with server-side code:
      /*
      // 1. Download the file from S3
      const { Body } = await s3Client.getObject({
        Bucket: s3Client.config.bucketName,
        Key: file.path.substring(1) // Remove leading slash
      }).promise();
      
      // 2. Use Sharp to resize the image
      const resizedImageBuffer = await sharp(Body)
        .resize(width, height, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality })
        .toBuffer();
      
      // 3. Upload the resized image back to S3 (overwriting the original)
      await s3Client.putObject({
        Bucket: s3Client.config.bucketName,
        Key: file.path.substring(1), // Remove leading slash
        Body: resizedImageBuffer,
        ContentType: file.type
      }).promise();
      
      // 4. Also update the thumbnail
      const thumbnailBuffer = await sharp(resizedImageBuffer)
        .resize(200, 200, { fit: 'inside', withoutEnlargement: true })
        .toBuffer();
      
      const extension = file.name.includes('.') ? file.name.substring(file.name.lastIndexOf('.')) : '';
      const baseName = file.name.substring(0, file.name.lastIndexOf('.'));
      const thumbnailKey = `${file.path.substring(0, file.path.lastIndexOf('/') + 1)}${baseName}_thumb${extension}`;
      
      await s3Client.putObject({
        Bucket: s3Client.config.bucketName,
        Key: thumbnailKey.substring(1), // Remove leading slash
        Body: thumbnailBuffer,
        ContentType: file.type
      }).promise();
      */
    }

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
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would generate a signed URL and trigger a download
      console.log(`Using ${s3Client.type} client to download file ${file.name} from ${s3Client.config.bucketName}`)

      // In a real implementation with server-side code:
      /*
      // 1. Generate a signed URL for the file
      const signedUrl = await getSignedUrl(s3Client, new GetObjectCommand({
        Bucket: s3Client.config.bucketName,
        Key: file.path.substring(1) // Remove leading slash
      }), { expiresIn: 3600 });
      
      // 2. Trigger download using the signed URL
      window.open(signedUrl, '_blank');
      */
    }

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // For mock data, just open the URL in a new tab
    if (file.url) {
      // In a real implementation, you would use a proper download mechanism
      // For now, we'll just simulate a download by opening the URL
      window.open(file.url, "_blank")
    }
  }

  const downloadMultipleFiles = async (items: FileItem[]): Promise<void> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would download multiple files as a zip
      console.log(`Using ${s3Client.type} client to download multiple files from ${s3Client.config.bucketName}`)

      // In a real implementation with server-side code:
      /*
      // 1. Create a new zip file
      const zip = new JSZip();
      
      // 2. Add each file to the zip
      for (const item of items) {
        if (item.type === 'file') {
          // Download the file from S3
          const { Body } = await s3Client.getObject({
            Bucket: s3Client.config.bucketName,
            Key: item.path.substring(1) // Remove leading slash
          }).promise();
          
          // Add the file to the zip
          zip.file(item.name, Body);
        } else if (item.type === 'folder') {
          // For folders, recursively add all files in the folder
          // This would require additional logic to list all files in the folder
        }
      }
      
      // 3. Generate the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      
      // 4. Trigger download of the zip file
      saveAs(zipBlob, 'download.zip');
      */
    }

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // For mock data, create a simple zip file with dummy content
    const zip = new JSZip()

    // Add files to the zip
    for (const item of items) {
      if (item.type === "file") {
        // Add a dummy file to the zip
        zip.file(item.name, `This is a mock content for ${item.name}`)
      } else if (item.type === "folder") {
        // For folders, add a dummy file in a folder
        zip.folder(item.name)?.file("readme.txt", `This is a mock folder: ${item.name}`)
      }
    }

    // Generate the zip file
    const zipBlob = await zip.generateAsync({ type: "blob" })

    // Trigger download of the zip file
    FileSaver.saveAs(zipBlob, "download.zip")
  }

  const listAllFolders = async (): Promise<FileItem[]> => {
    // If we have a real S3 client, use it
    if (s3Client) {
      // In a real implementation, this would recursively list all folders
      console.log(`Using ${s3Client.type} client to list all folders in ${s3Client.config.bucketName}`)

      // In a real implementation with server-side code:
      /*
      // This would require recursively listing all objects with a delimiter
      // and collecting all common prefixes (folders)
      const allFolders: FileItem[] = [];
      
      const listFoldersRecursive = async (prefix: string) => {
        const { CommonPrefixes } = await s3Client.send(new ListObjectsV2Command({
          Bucket: s3Client.config.bucketName,
          Delimiter: '/',
          Prefix: prefix
        }));
        
        if (CommonPrefixes) {
          for (const commonPrefix of CommonPrefixes) {
            if (commonPrefix.Prefix) {
              const folderPath = '/' + commonPrefix.Prefix;
              const folderName = commonPrefix.Prefix.split('/').filter(Boolean).pop() || '';
              
              allFolders.push({
                id: `folder-${folderPath}`,
                name: folderName,
                path: folderPath,
                type: 'folder',
                modified: new Date().toISOString()
              });
              
              // Recursively list subfolders
              await listFoldersRecursive(commonPrefix.Prefix);
            }
          }
        }
      };
      
      await listFoldersRecursive('');
      
      return allFolders;
      */
    }

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    // For mock data, collect all folders from the mock data
    const allFolders: FileItem[] = []

    // Add root folder
    // @ts-expect-error likely failing
    allFolders.push({
      id: "root",
      name: "Root",
      path: "/",
      type: "folder",
      modified: new Date().toISOString(),
    })

    // Collect all folders from mock data
    for (const path in mockFolders) {
      for (const folder of mockFolders[path]) {
        // @ts-expect-error expect
        allFolders.push({
          ...folder,
          type: "folder",
        })
      }
    }

    return allFolders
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
    downloadFile,
    downloadMultipleFiles,
    listAllFolders,
    uploadToS3: async ({
      file,
      path,
      onProgress,
    }: {
      file: File
      path: string
      onProgress: (progress: number) => void
    }) => {
      // If we have a real S3 client, use it
      if (s3Client) {
        // In a real implementation, this would use the S3 client to upload files
        console.log(`Using ${s3Client.type} client to upload file to ${s3Client.config.bucketName}`)
      }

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
        type: file.type,
        size: file.size,
        modified: new Date().toISOString(),
        url: `https://example.com${normalizedPath}${file.name}`,
      }

      // Generate thumbnail for image files
      if (file.type.startsWith("image/")) {
        const extension = file.name.includes(".") ? file.name.substring(file.name.lastIndexOf(".")) : ""
        const baseName = file.name.substring(0, file.name.lastIndexOf("."))
        newFile.thumbnailUrl = `https://example.com${normalizedPath}${baseName}_thumb${extension}`
      }

      mockFiles[normalizedPath].push(newFile)

      return newFile
    },
  }
}

