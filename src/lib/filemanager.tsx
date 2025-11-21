import { createMinioAdapter } from "@/adapters/minio-adapter";
import { createMockAdapter } from "@/adapters/mock-adapter";
import { createLocalAdapter } from "@/adapters/local-adapter";
// import { createSupabaseAdapter } from "@/adapters/supabase-adapter";

// MinIO adapter configuration
export const minioStorageAdapter = createMinioAdapter({
  bucketName: process.env.NEXT_PUBLIC_S3_BUCKET_NAME!,
  endpoint: process.env.NEXT_PUBLIC_S3_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.NEXT_PUBLIC_S3_ACCESS_KEY!,
    secretAccessKey: process.env.NEXT_PUBLIC_S3_SECRET_KEY!,
  },
  region: process.env.NEXT_PUBLIC_S3_REGION!,
});

// Mock adapter configuration
export const mockStorageAdapter = createMockAdapter();

// Local adapter configuration
export const localStorageAdapter = createLocalAdapter();

// Supabase adapter configuration
// export const supabaseStorageAdapter = createSupabaseAdapter({
//   bucketName: process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'files',
// });

// Default adapter to use (can be switched between MinIO and Supabase)
// To use Supabase storage, uncomment the line below and comment out the MinIO line
export const fileStorageAdapter = localStorageAdapter;

// Using MinIO adapter by default
// export const fileStorageAdapter = minioStorageAdapter;