"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FileList } from "./file-list";
import { Breadcrumb } from "./breadcrumb";
import type { FileItem, FileSelectorProps } from "@/types/file-manager/file-manager-types";
import { ContextMenu } from "./context-menu";
import { ImageEditor } from "./image-editor";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export function FileSelector({
  storageAdapter,
  multiple = false,
  onSelect,
  rootFolder = "/",
  fileTypes,
  className = "",
}: FileSelectorProps) {
  const [currentPath, setCurrentPath] = useState(rootFolder);
  const [selectedItems, setSelectedItems] = useState<FileItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Image Editing State
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<FileItem | null>(null);
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [contextMenuTarget, setContextMenuTarget] = useState<FileItem | null>(null);

  // Load files and folders
  const loadFiles = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await storageAdapter.listObjects(currentPath, fileTypes);
      setFiles(result.files);
      setFolders(result.folders);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadFiles();
  }, [currentPath]);

  // Clear selection when changing folders
  useEffect(() => {
    setSelectedItems([]);
  }, [currentPath]);

  const handlePathChange = (newPath: string) => {
    setCurrentPath(newPath);
  };

  const handleSelect = (item: FileItem, isMultiSelect: boolean) => {
    if (!multiple) {
      setSelectedItems([item]);
      return;
    }

    if (isMultiSelect) {
      const isSelected = selectedItems.some((i) => i.id === item.id);
      if (isSelected) {
        setSelectedItems(selectedItems.filter((i) => i.id !== item.id));
      } else {
        setSelectedItems([...selectedItems, item]);
      }
    } else {
      setSelectedItems([item]);
    }
  };

  const handleOpenFolder = (folder: string) => {
    setCurrentPath(folder);
  };

  const handleOpenFile = (file: FileItem) => {
    setSelectedItems([file]);
  };

  const handleConfirmSelection = () => {    
    const selectedUrl = selectedItems
      .filter((item) => item.type !== "folder")
      .map((item) => item.url);
    onSelect(selectedUrl);
  };

  const handleContextMenu = (e: React.MouseEvent, item: FileItem) => {
    e.preventDefault();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });
    setContextMenuTarget(item);

    // Select the item if it's not already selected
    if (!selectedItems.some((i) => i.id === item.id)) {
      setSelectedItems([item]);
    }
  };

  const handleEditImage = (file: FileItem) => {
    setImageToEdit(file);
    setIsEditingImage(true);
  };

  const handleEditSave = async (
    operations: any[],
    saveOptions: any
  ) => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized", {
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500"
      });
      return;
    }

    if (!imageToEdit) return;

    try {
      await storageAdapter.editImage(imageToEdit, operations, saveOptions);
      setIsEditingImage(false);
      setImageToEdit(null);
      loadFiles();
      toast("Image edited successfully");
    } catch (error) {
      toast(`Failed to edit image: ${
          error instanceof Error ? error.message : "Unknown error"
        }`, {
        description: `Failed to edit image: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500"
      });
    }
  };

  return (
    <div
      className={`flex flex-col min-h-[300px] border rounded-lg overflow-hidden ${className}`}
    >
      <div className="p-2 border-b">
        <Breadcrumb path={currentPath} onNavigate={handlePathChange} />
      </div>

      <div className="flex-1 overflow-auto">
        <FileList
          files={files}
          folders={folders}
          isLoading={isLoading}
          error={error}
          selectedItems={selectedItems}
          onSelect={handleSelect}
          onOpenFolder={handleOpenFolder}
          onOpenFile={handleOpenFile}
          currentPath={currentPath}
          onMoveItems={() => {}}
          onContextMenu={handleContextMenu}
        />
      </div>

      <div className="p-2 border-t flex justify-between items-center">
        <div className="text-sm text-muted-foreground">
          {selectedItems.length} item{selectedItems.length !== 1 ? "s" : ""}{" "}
          selected
        </div>
        <Button
          type="button"
          onClick={handleConfirmSelection}
          disabled={
            selectedItems.length === 0 ||
            selectedItems.some((item) => item.type === "folder")
          }
        >
          Select{" "}
          {multiple
            ? `(${
                selectedItems.filter((item) => item.type !== "folder").length
              })`
            : ""}
        </Button>
      </div>

      {/* Context Menu */}
      {contextMenuPosition && (
        <ContextMenu
          position={contextMenuPosition}
          item={contextMenuTarget}
          selectedItems={selectedItems}
          onClose={() => setContextMenuPosition(null)}
          onOpen={() => {}}
          onRename={() => {}}
          onDelete={() => {}}
          onCopy={() => {}}
          onCut={() => {}}
          onPaste={() => {}}
          canPaste={false}
          onDownload={() => {}}
          onResizeImage={() => {
            if (
              selectedItems.length === 1 &&
              selectedItems[0].type.startsWith("image/")
            ) {
              handleEditImage(selectedItems[0]);
              setContextMenuPosition(null);
            }
          }}
        />
      )}

      {/* Image Edit Dialog */}
      <Dialog open={isEditingImage} onOpenChange={setIsEditingImage}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Image Editor</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 p-4">
            {imageToEdit && (
              <ImageEditor
                file={imageToEdit}
                onSave={handleEditSave}
                onCancel={() => {
                  setIsEditingImage(false);
                  setImageToEdit(null);
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
