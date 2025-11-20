"use client"

import type React from "react"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/tablescn"
import { FileIcon } from "./file-icon"
import { Skeleton } from "@/components/ui/skeleton"
import { Folder, AlertCircle } from "lucide-react"
import { formatFileSize, formatDate } from "@/lib/utils"
import type { FileItem } from "./index"

interface FolderItem {
  id: string
  name: string
  path: string
  modified: string
}

interface FileListProps {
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

export function FileList({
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
}: FileListProps) {
  const [sortField, setSortField] = useState<"name" | "size" | "modified">("name")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [draggedItems, setDraggedItems] = useState<FileItem[]>([])
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null)

  const handleSort = (field: "name" | "size" | "modified") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const sortedFiles = [...files].sort((a, b) => {
    if (sortField === "name") {
      return sortDirection === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    } else if (sortField === "size") {
      return sortDirection === "asc" ? (a.size || 0) - (b.size || 0) : (b.size || 0) - (a.size || 0)
    } else {
      return sortDirection === "asc"
        ? new Date(a.modified || "").getTime() - new Date(b.modified || "").getTime()
        : new Date(b.modified || "").getTime() - new Date(a.modified || "").getTime()
    }
  })

  const sortedFolders = [...folders].sort((a, b) => {
    if (sortField === "name") {
      return sortDirection === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    } else if (sortField === "modified") {
      return sortDirection === "asc"
        ? new Date(a.modified).getTime() - new Date(b.modified).getTime()
        : new Date(b.modified).getTime() - new Date(a.modified).getTime()
    }
    return 0
  })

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
      <div className="p-4">
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
          ))}
        </div>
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
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead className="cursor-pointer" onClick={() => handleSort("name")}>
            Name {sortField === "name" && (sortDirection === "asc" ? "↑" : "↓")}
          </TableHead>
          <TableHead className="cursor-pointer" onClick={() => handleSort("size")}>
            Size {sortField === "size" && (sortDirection === "asc" ? "↑" : "↓")}
          </TableHead>
          <TableHead className="cursor-pointer" onClick={() => handleSort("modified")}>
            Modified {sortField === "modified" && (sortDirection === "asc" ? "↑" : "↓")}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedFolders.map((folder) => {
          const folderItem = {
            ...folder,
            type: "folder" as const,
            size: 0,
            url: "",
          }

          return (
            <TableRow
              key={folder.id}
              className={`cursor-pointer hover:bg-muted ${
                dragOverFolder === folder.path ? "bg-blue-100 dark:bg-blue-900" : ""
              }`}
              onDoubleClick={() => onOpenFolder(folder.path)}
              onClick={(e) => onSelect(folderItem, e.ctrlKey || e.metaKey)}
              onContextMenu={(e) => onContextMenu(e, folderItem)}
              onDragOver={(e) => handleDragOver(e, folder.path)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, folder.path)}
              data-selected={selectedItems.some((item) => item.id === folder.id)}
              style={{
                backgroundColor: selectedItems.some((item) => item.id === folder.id)
                  ? "rgba(0, 0, 0, 0.05)"
                  : undefined,
              }}
            >
              <TableCell>
                <Folder className="h-5 w-5 text-blue-500" />
              </TableCell>
              <TableCell>{folder.name}</TableCell>
              <TableCell>Folder</TableCell>
              <TableCell>{formatDate(folder.modified)}</TableCell>
            </TableRow>
          )
        })}

        {sortedFiles.map((file) => (
          <TableRow
            key={file.id}
            className="cursor-pointer hover:bg-muted"
            onDoubleClick={() => onOpenFile(file)}
            onClick={(e) => onSelect(file, e.ctrlKey || e.metaKey)}
            onContextMenu={(e) => onContextMenu(e, file)}
            draggable
            onDragStart={(e) => handleDragStart(e, file)}
            data-selected={selectedItems.some((item) => item.id === file.id)}
            style={{
              backgroundColor: selectedItems.some((item) => item.id === file.id) ? "rgba(0, 0, 0, 0.05)" : undefined,
            }}
          >
            <TableCell>
              <FileIcon fileType={file.type} />
            </TableCell>
            <TableCell>{file.name}</TableCell>
            <TableCell>{formatFileSize(file.size || 0)}</TableCell>
            <TableCell>{formatDate(file.modified || "")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

