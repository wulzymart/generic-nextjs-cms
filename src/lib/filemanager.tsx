import { createMinioAdapter } from "@/adapters/minio-adapter";
import { createMockAdapter } from "@/adapters/mock-adapter";
import { createLocalAdapter } from "@/adapters/local-adapter";
// import { createSupabaseAdapter } from "@/adapters/supabase-adapter";

// Validate environment variables at startup
function validateEnvVar(name: string, value: string | undefined): string {
  if (!value) {
    console.warn(
      `Warning: ${name} is not set. Using local adapter as fallback.`
    );
    return "";
  }
  return value;
}

// MinIO adapter configuration
// WARNING: These should NOT use NEXT_PUBLIC_ prefix as they are server-side secrets
// Only use this adapter on the server side, never expose to client
export const minioStorageAdapter = createMinioAdapter({
  bucketName: validateEnvVar("S3_BUCKET_NAME", process.env.S3_BUCKET_NAME),
  endpoint: validateEnvVar("S3_ENDPOINT", process.env.S3_ENDPOINT),
  credentials: {
    accessKeyId: validateEnvVar("S3_ACCESS_KEY", process.env.S3_ACCESS_KEY),
    secretAccessKey: validateEnvVar("S3_SECRET_KEY", process.env.S3_SECRET_KEY),
  },
  region: validateEnvVar("S3_REGION", process.env.S3_REGION),
});

// Mock adapter configuration
export const mockStorageAdapter = createMockAdapter();

// Local adapter configuration
export const localStorageAdapter = createLocalAdapter();

// Supabase adapter configuration
// export const supabaseStorageAdapter = createSupabaseAdapter({
//   bucketName: process.env.SUPABASE_STORAGE_BUCKET || 'files',
// });

// Default adapter to use (can be switched between MinIO and Supabase)
// To use Supabase storage, uncomment the line below and comment out the MinIO line
export const fileStorageAdapter = localStorageAdapter;

// Using MinIO adapter by default
// export const fileStorageAdapter = minioStorageAdapter;
