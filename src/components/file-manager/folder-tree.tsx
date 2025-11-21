"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { ChevronRight, ChevronDown, Folder, FolderOpen, Trash2 } from "lucide-react"
import type { FileItem } from "./index"

interface FolderTreeProps {
  folders: FileItem[]
  currentPath: string
  onSelectFolder: (path: string) => void
  isTrashView?: boolean
  onSelectTrash?: () => void
}

interface FolderNode {
  id: string
  name: string
  path: string
  children: FolderNode[]
}

export function FolderTree({ folders, currentPath, onSelectFolder, isTrashView = false, onSelectTrash }: FolderTreeProps) {
  const [folderTree, setFolderTree] = useState<FolderNode>({ id: "root", name: "Root", path: "/", children: [] })
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["/"])) // Root is expanded by default

  useEffect(() => {
    // Build folder tree from flat list
    const buildFolderTree = () => {
      const root: FolderNode = { id: "root", name: "Root", path: "/", children: [] }

      // Sort folders by path to ensure parents come before children
      const sortedFolders = [...folders].sort((a, b) => a.path.localeCompare(b.path))

      // Add each folder to the tree
      for (const folder of sortedFolders) {
        if (folder.path === "/") continue // Skip root

        // Split path into segments
        const segments = folder.path.split("/").filter(Boolean)

        // Start at root
        let currentNode = root
        let currentPath = "/"

        // Navigate to the parent folder
        for (let i = 0; i < segments.length - 1; i++) {
          const segment = segments[i]
          currentPath += segment + "/"

          // Find or create child node
          let childNode = currentNode.children.find((child) => child.path === currentPath)

          if (!childNode) {
            childNode = {
              id: `folder-${currentPath}`,
              name: segment,
              path: currentPath,
              children: [],
            }
            currentNode.children.push(childNode)
          }

          currentNode = childNode
        }

        // Add the folder itself
        const folderName = segments[segments.length - 1]
        currentNode.children.push({
          id: folder.id,
          name: folderName,
          path: folder.path,
          children: [],
        })
      }

      return root
    }

    setFolderTree(buildFolderTree())

    // Auto-expand folders in the current path
    if (currentPath !== "/") {
      const pathSegments = currentPath.split("/").filter(Boolean)
      let path = "/"
      const newExpandedFolders = new Set(expandedFolders)
      newExpandedFolders.add(path)

      for (const segment of pathSegments) {
        path += segment + "/"
        newExpandedFolders.add(path)
      }

      setExpandedFolders(newExpandedFolders)
    }
  }, [folders, currentPath])

  const toggleFolder = (path: string, e: React.MouseEvent) => {
    e.stopPropagation()

    const newExpandedFolders = new Set(expandedFolders)
    if (newExpandedFolders.has(path)) {
      newExpandedFolders.delete(path)
    } else {
      newExpandedFolders.add(path)
    }

    setExpandedFolders(newExpandedFolders)
  }

  const renderFolderNode = (node: FolderNode, level = 0) => {
    const isExpanded = expandedFolders.has(node.path)
    const isSelected = currentPath === node.path

    return (
      <div key={node.id} className="select-none">
        <div
          className={`flex items-center py-1 px-2 cursor-pointer hover:bg-muted ${
            isSelected ? "bg-muted font-medium" : ""
          }`}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => onSelectFolder(node.path)}
        >
          {node.children.length > 0 ? (
            <span className="mr-1 text-muted-foreground" onClick={(e) => toggleFolder(node.path, e)}>
              {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </span>
          ) : (
            <span className="w-4 mr-1"></span>
          )}

          {isSelected ? (
            <FolderOpen size={16} className="mr-2 text-blue-500" />
          ) : (
            <Folder size={16} className="mr-2 text-blue-500" />
          )}

          <span className="truncate">{node.name === "Root" ? "Home" : node.name}</span>
        </div>

        {isExpanded && node.children.length > 0 && (
          <div>
            {node.children
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((child) => renderFolderNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-2">
      <div className="text-sm font-medium mb-2">Folders</div>
      {renderFolderNode(folderTree)}
      <div className="mt-2 pt-2 border-t">
        <div
          className={`flex items-center py-1 px-2 cursor-pointer hover:bg-muted ${
            isTrashView ? "bg-muted font-medium" : ""
          }`}
          onClick={onSelectTrash}
        >
          <Trash2 size={16} className="mr-2 text-red-500" />
          <span className="truncate">Trash</span>
        </div>
      </div>
    </div>
  )
}

