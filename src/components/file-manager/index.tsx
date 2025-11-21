"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { FileList } from "./file-list";
import { FileGrid } from "./file-grid";
import { FolderTree } from "./folder-tree";
import { Breadcrumb } from "./breadcrumb";
import { Toolbar } from "./toolbar";
import { FileUploader } from "./file-uploader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner"
import { ImageEditor } from "./image-editor";
import { ContextMenu } from "./context-menu";
import { FilePreview } from "./file-preview";
import {
  ResizablePanel,
  ResizablePanelGroup,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FileManagerProps, FileItem } from "@/types/file-manager/file-manager-types"



export function FileManager({
  storageAdapter,
  rootFolder = "/",
  onFileOpen,
  className = "",
  allowedFileTypes,
  maxFileSize,
  defaultViewMode = "list",
  showSidebar = true,
}: FileManagerProps) {
  const [currentPath, setCurrentPath] = useState(rootFolder);
  const [selectedItems, setSelectedItems] = useState<FileItem[]>([]);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">(defaultViewMode);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<FileItem | null>(null);
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [contextMenuTarget, setContextMenuTarget] = useState<FileItem | null>(
    null
  );
  const [clipboard, setClipboard] = useState<{
    action: "copy" | "cut";
    items: FileItem[];
  } | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(!showSidebar);
  const [allFolders, setAllFolders] = useState<FileItem[]>([]);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isTrashView, setIsTrashView] = useState(false);

  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Load files and folders
  const loadFiles = async () => {
    if (!storageAdapter) {
      setError(new Error("Storage adapter is not initialized"));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let result;
      if (isTrashView) {
        result = await storageAdapter.listTrashedItems();
      } else {
        result = await storageAdapter.listObjects(
          currentPath,
          allowedFileTypes
        );
      }
      setFiles(result.files);
      setFolders(result.folders);
    } catch (err) {
      console.error("Error loading files:", err);
      setError(err instanceof Error ? err : new Error("Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  // Load all folders for the folder tree
  const loadAllFolders = async () => {
    if (!storageAdapter) {
      console.error("Storage adapter is not initialized");
      return;
    }

    try {
      const folders = await storageAdapter.listAllFolders(rootFolder);
      setAllFolders(folders);
    } catch (err) {
      console.error("Error loading folders:", err);
      // Add a default root folder if we can't load the folder structure
      setAllFolders([
        {
          id: "root",
          name: "Root",
          path: "/",
          type: "folder",
          size: 0,
          modified: new Date().toISOString(),
          url: "",
        },
      ]);
    }
  };

  // Initial load
  useEffect(() => {
    if (storageAdapter) {
      loadFiles();
    }
  }, [currentPath, storageAdapter, isTrashView]);

  useEffect(() => {
    if (storageAdapter) {
      loadAllFolders();
    }
  }, [rootFolder, storageAdapter]);

  // Clear selection when changing folders
  useEffect(() => {
    setSelectedItems([]);
  }, [currentPath]);

  const handlePathChange = (newPath: string) => {
    setCurrentPath(newPath);
  };

  const handleSelect = (item: FileItem, isMultiSelect: boolean) => {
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
    if (onFileOpen) {
      onFileOpen(file);
    } else {
      // Open file preview
      setPreviewFile(file);
      setIsPreviewOpen(true);
    }
  };

  const handleCreateFolder = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",
        {
          description: "Storage adapter is not initialized",
          className: "text-white bg-red-500",
        }  
      );
      return;
    }

    if (!newFolderName.trim()) {
      toast("Folder name cannot be empty",{
        description: "Folder name cannot be empty",
        className: "text-white bg-red-500",
      });
      return;
    }

    try {
      await storageAdapter.createFolder(currentPath, newFolderName);
      setIsCreateFolderOpen(false);
      setNewFolderName("");
      loadFiles();
      loadAllFolders();

      toast( `Folder "${newFolderName}" created successfully`,);
    } catch (error) {
      toast( `Failed to create folder: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
       
        description: `Failed to create folder: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
       className: "text-white bg-red-500",
      });
    }
  };

  const handleDelete = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",{
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500",
      });
      return;
    }

    if (selectedItems.length === 0) return;

    try {
      await storageAdapter.deleteObjects(selectedItems);
      setSelectedItems([]);
      loadFiles();
      loadAllFolders();

      toast(`${selectedItems.length} item(s) deleted successfully`);
    } catch (error) {
      toast(`Failed to delete items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
       
        description: `Failed to delete items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500",
      });
    }
  };

  const handleMoveToTrash = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized", {
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500",
      });
      return;
    }

    if (selectedItems.length === 0) return;

    try {
      await storageAdapter.moveToTrash(selectedItems);
      setSelectedItems([]);
      loadFiles();
      loadAllFolders();

      toast(`${selectedItems.length} item(s) moved to trash`);
    } catch (error) {
      toast(`Failed to move items to trash: ${
          error instanceof Error ? error.message : "Unknown error"
        }`, {
        description: `Failed to move items to trash: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500",
      });
    }
  };

  const handleRestoreFromTrash = async () => {
    if (!storageAdapter || !isTrashView) return;
    if (selectedItems.length === 0) return;

    try {
      await storageAdapter.restoreFromTrash(selectedItems);
      setSelectedItems([]);
      loadFiles();
      loadAllFolders();

      toast(`${selectedItems.length} item(s) restored successfully`);
    } catch (error) {
      toast(`Failed to restore items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`, {
        description: `Failed to restore items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500",
      });
    }
  };

  const handlePermanentDelete = async () => {
    if (!storageAdapter || !isTrashView) return;
    if (selectedItems.length === 0) return;

    const confirmed = confirm(
      `Are you sure you want to permanently delete ${selectedItems.length} item(s)? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await storageAdapter.permanentlyDelete(selectedItems);
      setSelectedItems([]);
      loadFiles();

      toast(`${selectedItems.length} item(s) permanently deleted`);
    } catch (error) {
      toast(`Failed to permanently delete items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`, {
        description: `Failed to permanently delete items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500",
      });
    }
  };

  const handleEmptyTrash = async () => {
    if (!storageAdapter || !isTrashView) return;

    const confirmed = confirm(
      "Are you sure you want to empty the trash? All items will be permanently deleted. This action cannot be undone."
    );
    if (!confirmed) return;

    try {
      await storageAdapter.emptyTrash();
      setSelectedItems([]);
      loadFiles();

      toast("Trash emptied successfully");
    } catch (error) {
      toast(`Failed to empty trash: ${
          error instanceof Error ? error.message : "Unknown error"
        }`, {
        description: `Failed to empty trash: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500",
      });
    }
  };

  const handleRename = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",{
        
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500",
      });
      return;
    }

    if (selectedItems.length !== 1 || !renameValue.trim()) return;

    try {
      await storageAdapter.renameObject(selectedItems[0], renameValue);
      setIsRenaming(false);
      setRenameValue("");
      setSelectedItems([]);
      loadFiles();

      // Refresh folder tree if renaming a folder
      if (selectedItems[0].type === "folder") {
        loadAllFolders();
      }

      toast( `Item renamed successfully`);
    } catch (error) {
      toast(`Failed to rename item: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
        description: `Failed to rename item: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
       className: "text-white bg-red-500",
      });
    }
  };

  const handleUploadComplete = async () => {
    setIsUploadOpen(false);
    loadFiles();
    loadAllFolders();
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

  const handleMoveItems = async (items: FileItem[], targetPath: string) => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",{ description: "Storage adapter is not initialized",
        className: "text-white bg-red-500"
      });
      return;
    }

    try {
      await storageAdapter.moveObjects(items, targetPath);
      setSelectedItems([]);
      loadFiles();

      // Refresh folder tree if moving folders
      if (items.some((item) => item.type === "folder")) {
        loadAllFolders();
      }

      toast(`${items.length} item(s) moved successfully`);
    } catch (error) {
      toast(`Failed to move items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
        description: `Failed to move items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500"
      });
    }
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

  const handleCopy = () => {
    if (selectedItems.length === 0) return;

    setClipboard({
      action: "copy",
      items: [...selectedItems],
    });

    toast(`${selectedItems.length} item(s) copied to clipboard`);

    setContextMenuPosition(null);
  };

  const handleCut = () => {
    if (selectedItems.length === 0) return;

    setClipboard({
      action: "cut",
      items: [...selectedItems],
    });

    toast(`${selectedItems.length} item(s) cut to clipboard`);

    setContextMenuPosition(null);
  };

  const handlePaste = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",{
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500"
      });
      return;
    }

    if (!clipboard) return;

    try {
      if (clipboard.action === "copy") {
        await storageAdapter.copyObjects(clipboard.items, currentPath);
      } else {
        await storageAdapter.moveObjects(clipboard.items, currentPath);
      }

      loadFiles();

      // Refresh folder tree if pasting folders
      if (clipboard.items.some((item) => item.type === "folder")) {
        loadAllFolders();
      }

      // Clear clipboard if it was a cut operation
      if (clipboard.action === "cut") {
        setClipboard(null);
      }

      toast(`${clipboard.items.length} item(s) ${
          clipboard.action === "copy" ? "copied" : "moved"
        } successfully`,);
    } catch (error) {
      toast(`Failed to paste items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
        description: `Failed to paste items: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500"
      });
    }

    setContextMenuPosition(null);
  };

  const handleDownload = async () => {
    if (!storageAdapter) {
      toast("Storage adapter is not initialized",{
        description: "Storage adapter is not initialized",
        className: "text-white bg-red-500"
      });
      return;
    }

    if (selectedItems.length === 0) return;

    try {
      if (selectedItems.length === 1 && selectedItems[0].type === "file") {
        // Single file download
        await storageAdapter.downloadFile(selectedItems[0]);
      } else {
        // Multiple files or folder download
        await storageAdapter.downloadMultipleFiles(selectedItems);
      }

      toast(`Download started successfully`);
    } catch (error) {
      toast(`Failed to download: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,{
        description: `Failed to download: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        className: "text-white bg-red-500"
      });
    }

    setContextMenuPosition(null);
  };

  const handleClickOutside = () => {
    setContextMenuPosition(null);
  };

  // If storage adapter is not provided, show an error message
  if (!storageAdapter) {
    return (
      <div
        className={`flex flex-col items-center justify-center h-[600px] border rounded-lg overflow-hidden ${className}`}
      >
        <div className="text-center p-4">
          <h3 className="text-lg font-medium text-red-500">
            Storage Adapter Not Configured
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            Please provide a valid storage adapter to the FileManager component.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col h-[600px] border rounded-lg overflow-hidden ${className}`}
      onClick={handleClickOutside}
    >
      <div className="p-2 border-b">
        <Breadcrumb path={currentPath} onNavigate={handlePathChange} />
      </div>

      <Toolbar
        selectedItems={selectedItems}
        onCreateFolder={() => setIsCreateFolderOpen(true)}
        onDelete={isTrashView ? handlePermanentDelete : handleMoveToTrash}
        onRename={() => {
          if (selectedItems.length === 1) {
            setRenameValue(selectedItems[0].name);
            setIsRenaming(true);
          }
        }}
        onUpload={() => setIsUploadOpen(true)}
        onRefresh={loadFiles}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onResizeImage={() => {
          if (
            selectedItems.length === 1 &&
            selectedItems[0].type.startsWith("image/")
          ) {
            handleEditImage(selectedItems[0]);
          }
        }}
        onCopy={handleCopy}
        onCut={handleCut}
        onPaste={handlePaste}
        canPaste={!!clipboard}
        onDownload={handleDownload}
        isTrashView={isTrashView}
        onRestore={handleRestoreFromTrash}
        onEmptyTrash={handleEmptyTrash}
      />

      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {!sidebarCollapsed && (
            <>
              <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
                <div className="h-full overflow-auto border-r">
                  <FolderTree
                    folders={allFolders.filter(folder => !folder.path.startsWith('.trash'))}
                    currentPath={currentPath}
                    onSelectFolder={(path) => {
                      setIsTrashView(false);
                      handlePathChange(path);
                    }}
                    isTrashView={isTrashView}
                    onSelectTrash={() => setIsTrashView(true)}
                  />
                </div>
              </ResizablePanel>
              <ResizableHandle withHandle />
            </>
          )}

          <ResizablePanel defaultSize={sidebarCollapsed ? 100 : 80}>
            <div className="relative h-full overflow-auto">
              {showSidebar && (
                <button
                  className="absolute top-2 left-2 z-10 p-1 rounded-full bg-background border shadow-sm"
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                >
                  {sidebarCollapsed ? (
                    <ChevronRight size={16} />
                  ) : (
                    <ChevronLeft size={16} />
                  )}
                </button>
              )}

              {viewMode === "list" ? (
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
                  onMoveItems={handleMoveItems}
                  onContextMenu={handleContextMenu}
                />
              ) : (
                <FileGrid
                  files={files}
                  folders={folders}
                  isLoading={isLoading}
                  error={error}
                  selectedItems={selectedItems}
                  onSelect={handleSelect}
                  onOpenFolder={handleOpenFolder}
                  onOpenFile={handleOpenFile}
                  currentPath={currentPath}
                  onMoveItems={handleMoveItems}
                  onContextMenu={handleContextMenu}
                />
              )}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* Context Menu */}
      {contextMenuPosition && (
        <ContextMenu
          position={contextMenuPosition}
          item={contextMenuTarget}
          selectedItems={selectedItems}
          onClose={() => setContextMenuPosition(null)}
          onOpen={() => contextMenuTarget && handleOpenFile(contextMenuTarget)}
          onRename={() => {
            if (selectedItems.length === 1) {
              setRenameValue(selectedItems[0].name);
              setIsRenaming(true);
              setContextMenuPosition(null);
            }
          }}
          onDelete={isTrashView ? handlePermanentDelete : handleMoveToTrash}
          onCopy={handleCopy}
          onCut={handleCut}
          onPaste={handlePaste}
          canPaste={!!clipboard}
          onDownload={handleDownload}
          onResizeImage={() => {
            if (
              selectedItems.length === 1 &&
              selectedItems[0].type.startsWith("image/")
            ) {
              handleEditImage(selectedItems[0]);
              setContextMenuPosition(null);
            }
          }}
          isTrashView={isTrashView}
          onRestore={handleRestoreFromTrash}
        />
      )}

      {/* File Preview */}
      <FilePreview
        file={previewFile}
        isOpen={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
          setPreviewFile(null);
        }}
      />

      {/* Upload Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Files</DialogTitle>
          </DialogHeader>
          <FileUploader
            storageAdapter={storageAdapter}
            currentPath={currentPath}
            onUploadComplete={handleUploadComplete}
            maxFileSize={maxFileSize}
            allowedFileTypes={allowedFileTypes}
          />
        </DialogContent>
      </Dialog>

      {/* Create Folder Dialog */}
      <Dialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="name" className="text-right">
                Name
              </label>
              <input
                id="name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="col-span-3 p-2 border rounded"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsCreateFolderOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateFolder}>Create</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Item</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="rename" className="text-right">
                New Name
              </label>
              <input
                id="rename"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="col-span-3 p-2 border rounded"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsRenaming(false)}>
              Cancel
            </Button>
            <Button onClick={handleRename}>Rename</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Edit Dialog */}
      <Dialog open={isEditingImage} onOpenChange={setIsEditingImage}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Image Editor</DialogTitle>
          </DialogHeader>
          {/* Remove default header/content padding for full custom layout */}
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

// Also export the types
export type { FileItem, FolderItem, S3Config } from "@/types/file-manager/file-manager-types";
