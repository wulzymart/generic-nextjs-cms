"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FileList } from "./file-manager/file-list";
import { Breadcrumb } from "./file-manager/breadcrumb";
import type { FileItem, FileSelectorProps } from "../../file-manager-types";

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
          onContextMenu={() => {}}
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
    </div>
  );
}
