"use client"

import { Button } from "@/components/ui/button"
import {
  FolderPlus,
  Trash2,
  Upload,
  RefreshCw,
  Pencil,
  Grid,
  List,
  ImageIcon,
  Copy,
  Scissors,
  Clipboard,
  Download,
} from "lucide-react"
import type { FileItem } from "./index"

interface ToolbarProps {
  selectedItems: FileItem[]
  onCreateFolder: () => void
  onDelete: () => void
  onRename: () => void
  onUpload: () => void
  onRefresh: () => void
  viewMode: "list" | "grid"
  onViewModeChange: (mode: "list" | "grid") => void
  onResizeImage: () => void
  onCopy: () => void
  onCut: () => void
  onPaste: () => void
  canPaste: boolean
  onDownload: () => void
}

export function Toolbar({
  selectedItems,
  onCreateFolder,
  onDelete,
  onRename,
  onUpload,
  onRefresh,
  viewMode,
  onViewModeChange,
  onResizeImage,
  onCopy,
  onCut,
  onPaste,
  canPaste,
  onDownload,
}: ToolbarProps) {
  const isImageSelected =
    selectedItems.length === 1 && selectedItems[0].type === "file" && selectedItems[0].type.startsWith("image/")

  return (
    <div className="flex items-center gap-2 p-2 border-b overflow-x-auto">
      <Button variant="outline" size="sm" onClick={onCreateFolder}>
        <FolderPlus className="h-4 w-4 mr-2" />
        New Folder
      </Button>

      <Button variant="outline" size="sm" onClick={onUpload}>
        <Upload className="h-4 w-4 mr-2" />
        Upload
      </Button>

      <div className="h-6 border-l mx-1"></div>

      <Button variant="outline" size="sm" onClick={onCopy} disabled={selectedItems.length === 0}>
        <Copy className="h-4 w-4 mr-2" />
        Copy
      </Button>

      <Button variant="outline" size="sm" onClick={onCut} disabled={selectedItems.length === 0}>
        <Scissors className="h-4 w-4 mr-2" />
        Cut
      </Button>

      <Button variant="outline" size="sm" onClick={onPaste} disabled={!canPaste}>
        <Clipboard className="h-4 w-4 mr-2" />
        Paste
      </Button>

      <div className="h-6 border-l mx-1"></div>

      <Button variant="outline" size="sm" onClick={onRename} disabled={selectedItems.length !== 1}>
        <Pencil className="h-4 w-4 mr-2" />
        Rename
      </Button>

      <Button variant="outline" size="sm" onClick={onDelete} disabled={selectedItems.length === 0}>
        <Trash2 className="h-4 w-4 mr-2" />
        Delete
      </Button>

      <Button variant="outline" size="sm" onClick={onDownload} disabled={selectedItems.length === 0}>
        <Download className="h-4 w-4 mr-2" />
        Download
      </Button>

      {isImageSelected && (
        <Button variant="outline" size="sm" onClick={onResizeImage}>
          <ImageIcon className="h-4 w-4 mr-2" />
          Resize
        </Button>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant={viewMode === "list" ? "default" : "ghost"}
          size="icon"
          onClick={() => onViewModeChange("list")}
          className="h-8 w-8"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === "grid" ? "default" : "ghost"}
          size="icon"
          onClick={() => onViewModeChange("grid")}
          className="h-8 w-8"
        >
          <Grid className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onRefresh} className="h-8 w-8">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

