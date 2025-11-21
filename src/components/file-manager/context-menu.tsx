"use client"

import { useEffect, useRef } from "react"
import type { FileItem } from "./index"
import { Copy, Scissors, Clipboard, Trash2, Pencil, ExternalLink, Download, ImageIcon, Eye, RefreshCw } from "lucide-react"

interface ContextMenuProps {
  position: { x: number; y: number }
  item: FileItem | null
  selectedItems: FileItem[]
  onClose: () => void
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
  onCopy: () => void
  onCut: () => void
  onPaste: () => void
  canPaste: boolean
  onDownload: () => void
  onResizeImage: () => void
  isTrashView?: boolean
  onRestore?: () => void
}

export function ContextMenu({
  position,
  item,
  selectedItems,
  onClose,
  onOpen,
  onRename,
  onDelete,
  onCopy,
  onCut,
  onPaste,
  canPaste,
  onDownload,
  onResizeImage,
  isTrashView = false,
  onRestore,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [onClose])

  useEffect(() => {
    // Adjust position if menu would go off screen
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect()
      const windowWidth = window.innerWidth
      const windowHeight = window.innerHeight

      let adjustedX = position.x
      let adjustedY = position.y

      if (position.x + rect.width > windowWidth) {
        adjustedX = windowWidth - rect.width - 10
      }

      if (position.y + rect.height > windowHeight) {
        adjustedY = windowHeight - rect.height - 10
      }

      menuRef.current.style.left = `${adjustedX}px`
      menuRef.current.style.top = `${adjustedY}px`
    }
  }, [position])

  const isFolder = item?.type === "folder"
  const isFile = item && !isFolder
  const isImage = isFile && item?.type.startsWith("image/")
  const multipleSelected = selectedItems.length > 1

  return (
    <div
      ref={menuRef}
      className="absolute z-50 min-w-[180px] bg-background border rounded-md shadow-md py-1 text-sm"
      style={{ left: position.x, top: position.y }}
    >
      {isFile && (
        <>
          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onOpen}>
            <Eye size={16} className="mr-2" />
            Preview
          </button>

          <button
            className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center"
            onClick={() => {
              window.open(item.url, "_blank")
              onClose()
            }}
          >
            <ExternalLink size={16} className="mr-2" />
            Open in New Tab
          </button>

          <hr className="my-1 border-muted" />
        </>
      )}

      <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onCopy}>
        <Copy size={16} className="mr-2" />
        Copy {multipleSelected ? `(${selectedItems.length})` : ""}
      </button>

      {isTrashView ? (
        <>
          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onRestore}>
            <RefreshCw size={16} className="mr-2" />
            Restore {multipleSelected ? `(${selectedItems.length})` : ""}
          </button>

          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center text-red-600" onClick={onDelete}>
            <Trash2 size={16} className="mr-2" />
            Delete Permanently {multipleSelected ? `(${selectedItems.length})` : ""}
          </button>
        </>
      ) : (
        <>
          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onCut}>
            <Scissors size={16} className="mr-2" />
            Cut {multipleSelected ? `(${selectedItems.length})` : ""}
          </button>

          <button
            className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center"
            onClick={onPaste}
            disabled={!canPaste}
          >
            <Clipboard size={16} className="mr-2" />
            Paste
          </button>

          <hr className="my-1 border-muted" />

          <button
            className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center"
            onClick={onRename}
            disabled={multipleSelected}
          >
            <Pencil size={16} className="mr-2" />
            Rename
          </button>

          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onDelete}>
            <Trash2 size={16} className="mr-2" />
            Move to Trash {multipleSelected ? `(${selectedItems.length})` : ""}
          </button>

          <button className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center" onClick={onDownload}>
            <Download size={16} className="mr-2" />
            Download {multipleSelected ? `(${selectedItems.length})` : ""}
          </button>

          {isImage && (
            <button
              className="w-full text-left px-3 py-1.5 hover:bg-muted flex items-center"
              onClick={onResizeImage}
              disabled={multipleSelected}
            >
              <ImageIcon size={16} className="mr-2" />
              Resize/Edit Image
            </button>
          )}
        </>
      )}
    </div>
  )
}

