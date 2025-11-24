export interface FileItem {
  id: string;
  name: string;
  type: string;
  path: string;
  size: number;
  modified: string;
  url: string;
  thumbnailUrl?: string;
  deletedAt?: string;
  deletedBy?: string;
  originalPath?: string;
}

export interface FolderItem {
  id: string;
  name: string;
  path: string;
  modified: string;
}

export interface S3Config {
  region?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
  };
  bucketName: string;
}

export type ImageOperation =
  | { type: "resize"; width: number; height: number; maintainAspectRatio: boolean }
  | { type: "crop"; x: number; y: number; width: number; height: number };

export interface SaveOptions {
  overwrite: boolean;
  newFilename?: string;
  quality?: number;
  format?: "jpeg" | "png" | "webp";
}

export interface StorageAdapter {
  listObjects: (
    path: string,
    fileTypes?: string[]
  ) => Promise<{ files: FileItem[]; folders: FolderItem[] }>;
  createFolder: (parentPath: string, folderName: string) => Promise<void>;
  deleteObjects: (items: FileItem[]) => Promise<void>;
  renameObject: (item: FileItem, newName: string) => Promise<void>;
  moveObjects: (items: FileItem[], targetPath: string) => Promise<void>;
  copyObjects: (items: FileItem[], targetPath: string) => Promise<void>;
  generateThumbnail: (file: FileItem) => Promise<string>;
  resizeImage: (
    file: FileItem,
    width: number,
    height: number,
    quality: number
  ) => Promise<void>;
  editImage: (
    file: FileItem,
    operations: ImageOperation[],
    saveOptions: SaveOptions
  ) => Promise<void>;
  downloadFile: (file: FileItem) => Promise<void>;
  downloadMultipleFiles: (items: FileItem[]) => Promise<void>;
  listAllFolders: (rootPath: string) => Promise<FileItem[]>;
  uploadFile: (
    file: File,
    path: string,
    onProgress: (progress: number) => void
  ) => Promise<FileItem>;
  // Trash operations
  moveToTrash: (items: FileItem[]) => Promise<void>;
  restoreFromTrash: (items: FileItem[]) => Promise<void>;
  permanentlyDelete: (items: FileItem[]) => Promise<void>;
  listTrashedItems: () => Promise<{ files: FileItem[]; folders: FolderItem[] }>;
  emptyTrash: () => Promise<void>;
}

export type FileManagerProps = {
  storageAdapter: StorageAdapter;
  rootFolder?: string;
  onFileOpen?: (file: FileItem) => void;
  className?: string;
  allowedFileTypes?: string[];
  maxFileSize?: number;
  defaultViewMode?: "list" | "grid";
  showSidebar?: boolean;
};

export interface FileSelectorProps {
  storageAdapter: StorageAdapter;
  multiple?: boolean;
  onSelect: (files: string[]) => void;
  rootFolder?: string;
  fileTypes?: string[];
  className?: string;
}

export interface FileUploaderProps {
  storageAdapter: StorageAdapter;
  currentPath?: string;
  onUploadComplete?: (files?: FileItem[]) => void;
  maxFileSize?: number;
  allowedFileTypes?: string[];
  className?: string;
  uploadedFiles?: FileItem[];
}
