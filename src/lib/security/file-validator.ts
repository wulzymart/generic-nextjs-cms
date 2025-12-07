/**
 * File Upload Validation and Security
 */

const ALLOWED_MIME_TYPES = {
  images: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
  ],
  documents: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  videos: ["video/mp4", "video/webm", "video/ogg"],
  audio: ["audio/mpeg", "audio/wav", "audio/ogg"],
} as const;

const MAX_FILE_SIZES = {
  image: 10 * 1024 * 1024, // 10MB
  document: 25 * 1024 * 1024, // 25MB
  video: 100 * 1024 * 1024, // 100MB
  audio: 50 * 1024 * 1024, // 50MB
  default: 10 * 1024 * 1024, // 10MB
} as const;

// Dangerous file extensions that should never be uploaded
const BLOCKED_EXTENSIONS = [
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".scr",
  ".sh",
  ".bash",
  ".ps1",
  ".vbs",
  ".js",
  ".jar",
  ".app",
  ".deb",
  ".rpm",
];

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedName?: string;
}

/**
 * Validate uploaded file
 */
export function validateFile(
  file: File,
  allowedTypes?: string[]
): FileValidationResult {
  // Check file size
  const maxSize = getMaxFileSize(file.type);
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds ${formatBytes(maxSize)} limit`,
    };
  }

  // Check if file type is allowed
  const types = allowedTypes || getAllAllowedMimeTypes();
  if (!types.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`,
    };
  }

  // Check file extension
  const ext = getFileExtension(file.name);
  if (BLOCKED_EXTENSIONS.includes(ext.toLowerCase())) {
    return {
      valid: false,
      error: `File extension ${ext} is not allowed`,
    };
  }

  // Sanitize filename
  const sanitizedName = sanitizeFileName(file.name);

  return {
    valid: true,
    sanitizedName,
  };
}

/**
 * Validate file path for security
 */
export function validateFilePath(filePath: string): FileValidationResult {
  // Check for path traversal attempts
  if (
    filePath.includes("..") ||
    filePath.includes("~") ||
    filePath.includes("//")
  ) {
    return {
      valid: false,
      error: "Invalid path: contains path traversal characters",
    };
  }

  // Check for absolute paths
  if (filePath.startsWith("/") && filePath.startsWith("//")) {
    return {
      valid: false,
      error: "Invalid path: absolute paths not allowed",
    };
  }

  // Check for null bytes
  if (filePath.includes("\x00")) {
    return {
      valid: false,
      error: "Invalid path: contains null bytes",
    };
  }

  return { valid: true };
}

/**
 * Sanitize filename
 */
export function sanitizeFileName(fileName: string): string {
  // Remove path separators
  let name = fileName.replace(/[/\\]/g, "");

  // Replace spaces with underscores
  name = name.replace(/\s+/g, "_");

  // Remove special characters except dots, dashes, and underscores
  name = name.replace(/[^a-zA-Z0-9._-]/g, "");

  // Remove leading dots (hidden files)
  name = name.replace(/^\.+/, "");

  // Limit length
  if (name.length > 255) {
    const ext = getFileExtension(name);
    const nameWithoutExt = name.slice(0, name.length - ext.length);
    name = nameWithoutExt.slice(0, 255 - ext.length) + ext;
  }

  return name || "unnamed_file";
}

/**
 * Get file extension including the dot
 */
export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot === -1 ? "" : fileName.slice(lastDot);
}

/**
 * Get maximum file size for a MIME type
 */
function getMaxFileSize(mimeType: string): number {
  if (mimeType.startsWith("image/")) return MAX_FILE_SIZES.image;
  if (mimeType.startsWith("video/")) return MAX_FILE_SIZES.video;
  if (mimeType.startsWith("audio/")) return MAX_FILE_SIZES.audio;
  if (mimeType.includes("pdf") || mimeType.includes("document"))
    return MAX_FILE_SIZES.document;
  return MAX_FILE_SIZES.default;
}

/**
 * Get all allowed MIME types
 */
function getAllAllowedMimeTypes(): string[] {
  return [
    ...ALLOWED_MIME_TYPES.images,
    ...ALLOWED_MIME_TYPES.documents,
    ...ALLOWED_MIME_TYPES.videos,
    ...ALLOWED_MIME_TYPES.audio,
  ];
}

/**
 * Format bytes to human-readable string
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

/**
 * Validate SVG content for XSS
 */
export async function validateSvgContent(content: string): Promise<boolean> {
  // Check for script tags
  if (/<script/i.test(content)) return false;

  // Check for event handlers
  if (/on\w+\s*=/i.test(content)) return false;

  // Check for javascript: protocol
  if (/javascript:/i.test(content)) return false;

  // Check for data: protocol with script
  if (/data:.*script/i.test(content)) return false;

  return true;
}

/**
 * Get MIME type from file extension
 */
export function getMimeTypeFromExtension(ext: string): string {
  const types: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx":
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mp3": "audio/mpeg",
  };

  return types[ext.toLowerCase()] || "application/octet-stream";
}
