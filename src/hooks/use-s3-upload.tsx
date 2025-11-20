"use client"

import { useS3 } from "./use-s3"
import type { S3Config } from "@/components/file-manager"

interface UploadToS3Props {
  file: File
  path: string
  onProgress: (progress: number) => void
}

export function useS3Upload(storageType: "s3" | "r2" | "minio" | string = "s3", s3Config?: S3Config) {
  const s3 = useS3(storageType, s3Config)

  const uploadToS3 = async ({ file, path, onProgress }: UploadToS3Props) => {
    return s3.uploadToS3({ file, path, onProgress })
  }

  return { uploadToS3 }
}

