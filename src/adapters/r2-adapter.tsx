"use client";

import type { StorageAdapter, S3Config } from "../types/file-manager/file-manager-types";
import { createS3Adapter } from "./s3-adapter";

export function createR2Adapter(config: S3Config): StorageAdapter {
  // Cloudflare R2 is S3-compatible, so we can use the S3 adapter with some modifications
  const r2Config: S3Config = {
    ...config,
    region: "auto",
    endpoint:
      config.endpoint ||
      `https://${config.credentials.accessKeyId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
  };

  return createS3Adapter(r2Config);
}
