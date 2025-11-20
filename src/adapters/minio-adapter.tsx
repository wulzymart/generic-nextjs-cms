"use client";


import { S3Config, StorageAdapter } from "../types/file-manager/file-manager-types";
import { createS3Adapter } from "./s3-adapter";

export function createMinioAdapter(config: S3Config): StorageAdapter {
  // MinIO is S3-compatible, so we can use the S3 adapter with some modifications
  const minioConfig: S3Config = {
    ...config, // MinIO doesn't require a specific region 
    forcePathStyle: true, // MinIO requires path style addressing
  };

  return createS3Adapter(minioConfig);
}
