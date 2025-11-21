"use client";

import type React from "react";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, X, Check, AlertCircle, Edit } from "lucide-react";
import type { FileUploaderProps } from "@/types/file-manager/file-manager-types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ImageEditor } from "./image-editor";

export function FileUploader({
  storageAdapter,
  currentPath = "/",
  onUploadComplete,
  maxFileSize = 50 * 1024 * 1024, // 50MB default
  allowedFileTypes,
  uploadedFiles,
    className = "",
  
}: FileUploaderProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>(
    {}
  );
  const filesProgress:Record<string, number> = {}
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // File renaming
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  const [renamingFile, setRenamingFile] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  
  // Image Editing
  const [editingFile, setEditingFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);

      // Validate file size and type
      const validFiles = newFiles.filter((file) => {
        if (file.size > maxFileSize) {
          setUploadErrors((prev) => ({
            ...prev,
            [file.name]: `File exceeds maximum size of ${
              maxFileSize / (1024 * 1024)
            }MB`,
          }));
          return false;
        }

        if (allowedFileTypes && !allowedFileTypes.includes(file.type)) {
          setUploadErrors((prev) => ({
            ...prev,
            [file.name]: `File type not allowed`,
          }));
          return false;
        }

        return true;
      });

      setFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();

    if (e.dataTransfer.files) {
      const newFiles = Array.from(e.dataTransfer.files);

      // Validate file size and type
      const validFiles = newFiles.filter((file) => {
        if (file.size > maxFileSize) {
          setUploadErrors((prev) => ({
            ...prev,
            [file.name]: `File exceeds maximum size of ${
              maxFileSize / (1024 * 1024)
            }MB`,
          }));
          return false;
        }

        if (allowedFileTypes && !allowedFileTypes.includes(file.type)) {
          setUploadErrors((prev) => ({
            ...prev,
            [file.name]: `File type not allowed`,
          }));
          return false;
        }

        return true;
      });

      setFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const removeFile = (fileName: string) => {
    setFiles(files.filter((file) => file.name !== fileName));

    // Also remove any errors for this file
    if (uploadErrors[fileName]) {
      const newErrors = { ...uploadErrors };
      delete newErrors[fileName];
      setUploadErrors(newErrors);
    }
    
    // Remove from fileNames mapping
    if (fileNames[fileName]) {
      const newFileNames = { ...fileNames };
      delete newFileNames[fileName];
      setFileNames(newFileNames);
    }
  };
  
  const startRename = (file: File) => {
    setRenamingFile(file.name);
    setRenameValue(fileNames[file.name] || file.name);
  };
  
  const validateAndSaveRename = (originalName: string) => {
    if (!renameValue.trim()) {
      setRenamingFile(null);
      return;
    }
    
    // Get extension from original filename
    const lastDot = originalName.lastIndexOf('.');
    const originalExt = lastDot > 0 ? originalName.substring(lastDot) : '';
    
    // Remove extension from new name if user added one
    let newBaseName = renameValue.trim();
    const userExtIndex = newBaseName.lastIndexOf('.');
    if (userExtIndex > 0) {
      newBaseName = newBaseName.substring(0, userExtIndex);
    }
    
    // Sanitize filename: remove special characters except dash and underscore
    newBaseName = newBaseName.replace(/[^a-zA-Z0-9-_]/g, '_');
    
    // Combine with original extension
    const newFileName = originalExt ? `${newBaseName}${originalExt}` : newBaseName;
    
    // Update fileNames mapping
    setFileNames(prev => ({
      ...prev,
      [originalName]: newFileName
    }));
    
    setRenamingFile(null);
  };

  const handleEdit = (file: File) => {
    setEditingFile(file);
    setIsEditing(true);
  };

  const handleClientSave = (newFile: File) => {
    if (!editingFile) return;
    
    // Replace the old file with the new one
    setFiles(files.map(f => f === editingFile ? newFile : f));
    
    setIsEditing(false);
    setEditingFile(null);
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;

    setUploading(true);

    // Initialize progress for all files
    const initialProgress: Record<string, number> = {};
    files.forEach((file) => {
      initialProgress[file.name] = 0;
      filesProgress[file.name] = 0;
    });
    setUploadProgress(initialProgress);

    try {
      // Upload each file
      for (const file of files) {
        try {
          // Create new File with renamed name if it exists
          const finalFileName = fileNames[file.name] || file.name;
          const fileToUpload = finalFileName !== file.name 
            ? new File([file], finalFileName, { type: file.type })
            : file;
          
         const newFile =  await storageAdapter.uploadFile(
            fileToUpload,
            currentPath,
            (progress: number) => {
              filesProgress[file.name] = progress;
              setUploadProgress((prev) => ({
                ...prev,
                [file.name]: progress,
              }));
            }
          );
          uploadedFiles?.push(newFile);
        } catch (error) {
          setUploadErrors((prev) => ({
            ...prev,
            [file.name]:
              error instanceof Error ? error.message : "Upload failed",
          }));
        }
      }
    } finally {
      setUploading(false);

      // Check if all uploads were successful
      const allSuccessful = files.every(
        (file) => !uploadErrors[file.name] && filesProgress[file.name] === 100
      );
     

      if (allSuccessful && onUploadComplete) {

        onUploadComplete();
        setFiles([]);
      }
    }
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div
        className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center gap-2"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <Upload className="h-10 w-10 text-muted-foreground" />
        <p className="text-sm text-center text-muted-foreground">
          Drag and drop files here, or click to select files
        </p>
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          type="button"
        >
          Select Files
        </Button>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
          multiple
          disabled={uploading}
        />
      </div>

      {files.length > 0 && (
        <div className="border rounded-lg overflow-hidden">
          <div className="p-2 bg-muted font-medium">
            Files to upload ({files.length})
          </div>
          <div className="divide-y">
            {files.map((file, index) => (
              <div key={index} className="p-2 flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex justify-between items-center gap-2">
                    {renamingFile === file.name ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              validateAndSaveRename(file.name);
                            } else if (e.key === 'Escape') {
                              setRenamingFile(null);
                            }
                          }}
                          className="flex-1 px-2 py-1 text-sm border rounded"
                          autoFocus
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => validateAndSaveRename(file.name)}
                          className="h-6 w-6 p-0"
                        >
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRenamingFile(null)}
                          className="h-6 w-6 p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-medium flex-1">
                          {fileNames[file.name] || file.name}
                        </div>
                        {!uploading && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => startRename(file)}
                              className="text-muted-foreground hover:text-foreground"
                              title="Rename file"
                            >
                              <Edit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => removeFile(file.name)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </div>

                  {uploadProgress[file.name] > 0 && (
                    <div className="mt-1">
                      <Progress
                        value={uploadProgress[file.name]}
                        className="h-1"
                      />
                    </div>
                  )}

                  {uploadErrors[file.name] && (
                    <div className="mt-1 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {uploadErrors[file.name]}
                    </div>
                  )}

                  {uploadProgress[file.name] === 100 &&
                    !uploadErrors[file.name] && (
                      <div className="mt-1 text-xs text-green-500 flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Upload complete
                      </div>
                    )}
                </div>
                
                {!uploading && file.type.startsWith('image/') && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(file)}
                    className="h-8 w-8"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <Button
        onClick={uploadFiles}
        disabled={files.length === 0 || uploading}
        className="w-full"
      >
        {uploading
          ? "Uploading..."
          : `Upload ${files.length} file${files.length !== 1 ? "s" : ""}`}
      </Button>

      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Image Editor</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 p-4">
            {editingFile && (
              <ImageEditor
                file={editingFile}
                onClientSave={handleClientSave}
                onCancel={() => {
                  setIsEditing(false);
                  setEditingFile(null);
                }}
                onSave={async () => {}} // Not used for client side
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
