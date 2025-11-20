"use client"

import type React from "react"

import { useState } from "react"
import type { FileItem } from "./index"
import { FileIcon } from "./file-icon"
import { Skeleton } from "@/components/ui/skeleton"
import { Folder, AlertCircle } from "lucide-react"
import { formatFileSize } from "@/lib/utils"

interface FolderItem {
  id: string
  name: string
  path: string
  modified: string
}

interface FileGridProps {
  files: FileItem[]
  folders: FolderItem[]
  isLoading: boolean
  error: Error | null
  selectedItems: FileItem[]
  onSelect: (item: FileItem, isMultiSelect: boolean) => void
  onOpenFolder: (path: string) => void
  onOpenFile: (file: FileItem) => void
  currentPath: string
  onMoveItems: (items: FileItem[], targetPath: string) => void
  onContextMenu: (e: React.MouseEvent, item: FileItem) => void
}

export function FileGrid({
  files,
  folders,
  isLoading,
  error,
  selectedItems,
  onSelect,
  onOpenFolder,
  onOpenFile,
  onMoveItems,
  onContextMenu,
}: FileGridProps) {
  const [draggedItems, setDraggedItems] = useState<FileItem[]>([])
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null)

  const handleDragStart = (e: React.DragEvent, item: FileItem) => {
    // If the item is not in the selected items, select only this item
    if (!selectedItems.some((i) => i.id === item.id)) {
      onSelect(item, false)
      setDraggedItems([item])
    } else {
      setDraggedItems(selectedItems)
    }

    // Set the drag data
    e.dataTransfer.setData("application/json", JSON.stringify(selectedItems))
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent, folderPath: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverFolder(folderPath)
  }

  const handleDragLeave = () => {
    setDragOverFolder(null)
  }

  const handleDrop = (e: React.DragEvent, targetPath: string) => {
    e.preventDefault()
    setDragOverFolder(null)

    // Get the dragged items
    const items = draggedItems.length > 0 ? draggedItems : JSON.parse(e.dataTransfer.getData("application/json"))

    // Move the items to the target folder
    onMoveItems(items, targetPath)
  }

  if (isLoading) {
    return (
      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center">
            <Skeleton className="h-24 w-24 rounded-md" />
            <Skeleton className="h-4 w-20 mt-2" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4">
        <AlertCircle className="h-10 w-10 text-red-500 mb-2" />
        <h3 className="text-lg font-medium">Error loading files</h3>
        <p className="text-sm text-muted-foreground">{error.message}</p>
      </div>
    )
  }

  if (folders.length === 0 && files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4">
        <Folder className="h-10 w-10 text-muted-foreground mb-2" />
        <h3 className="text-lg font-medium">This folder is empty</h3>
        <p className="text-sm text-muted-foreground">Upload files or create folders to get started</p>
      </div>
    )
  }

  return (
    <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {folders.map((folder) => {
        const folderItem = {
          ...folder,
          type: "folder" as const,
          size: 0,
          url: "",
        }

        return (
          <div
            key={folder.id}
            className={`flex flex-col items-center p-2 rounded-md cursor-pointer hover:bg-muted transition-colors ${
              dragOverFolder === folder.path ? "bg-blue-100 dark:bg-blue-900" : ""
            }`}
            onClick={(e) => onSelect(folderItem, e.ctrlKey || e.metaKey)}
            onContextMenu={(e) => onContextMenu(e, folderItem)}
            onDoubleClick={() => onOpenFolder(folder.path)}
            onDragOver={(e) => handleDragOver(e, folder.path)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, folder.path)}
            style={{
              backgroundColor: selectedItems.some((item) => item.id === folder.id) ? "rgba(0, 0, 0, 0.05)" : undefined,
            }}
          >
            <div className="h-24 w-24 flex items-center justify-center">
              <Folder className="h-16 w-16 text-blue-500" />
            </div>
            <div className="mt-2 text-center">
              <div className="text-sm font-medium truncate max-w-[100px]">{folder.name}</div>
              <div className="text-xs text-muted-foreground">Folder</div>
            </div>
          </div>
        )
      })}

      {files.map((file) => {
        const isImage = file.type.startsWith("image/")

        return (
          <div
            key={file.id}
            className="flex flex-col items-center p-2 rounded-md cursor-pointer hover:bg-muted transition-colors"
            onClick={(e) => onSelect(file, e.ctrlKey || e.metaKey)}
            onContextMenu={(e) => onContextMenu(e, file)}
            onDoubleClick={() => onOpenFile(file)}
            draggable
            onDragStart={(e) => handleDragStart(e, file)}
            style={{
              backgroundColor: selectedItems.some((item) => item.id === file.id) ? "rgba(0, 0, 0, 0.05)" : undefined,
            }}
          >
            <div className="h-24 w-24 flex items-center justify-center">
              {isImage && file.thumbnailUrl ? (
                <img
                  src={file.thumbnailUrl || "/placeholder.svg"}
                  alt={file.name}
                  className="h-24 w-24 object-cover rounded-md"
                />
              ) : (
                <div className="h-16 w-16 flex items-center justify-center">
                  <FileIcon fileType={file.type} size={48} />
                </div>
              )}
            </div>
            <div className="mt-2 text-center">
              <div className="text-sm font-medium truncate max-w-[100px]">{file.name}</div>
              <div className="text-xs text-muted-foreground">{formatFileSize(file.size || 0)}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

