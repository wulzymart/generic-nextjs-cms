"use client";

import type React from "react";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, X, Check, AlertCircle } from "lucide-react";
import type { FileUploaderProps } from "@/types/file-manager/file-manager-types";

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
         const newFile =  await storageAdapter.uploadFile(
            file,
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
                  <div className="flex justify-between">
                    <div className="text-sm font-medium">{file.name}</div>
                    {!uploading && (
                      <button
                        onClick={() => removeFile(file.name)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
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
    </div>
  );
}
