import { Client } from 'minio';

const MINIO_ENDPOINT = process.env.MINIO_ENDPOINT || 'localhost';
const MINIO_PORT = parseInt(process.env.MINIO_PORT || '9000', 10);
const MINIO_USE_SSL = process.env.MINIO_USE_SSL === 'true';
const MINIO_ACCESS_KEY = process.env.MINIO_ROOT_USER || 'minio';
const MINIO_SECRET_KEY = process.env.MINIO_ROOT_PASSWORD || 'minio123';

// Define standard buckets used across the platform
const BUCKETS = [
  'customer-documents',
  'uploads',
  'contracts',
  'chat-attachments',
  'job-photos',
];

// Export default bucket for customer documents
export const CUSTOMER_DOCUMENTS_BUCKET = 'customer-documents';

// Initialize MinIO client
export const minioClient = new Client({
  endPoint: MINIO_ENDPOINT,
  port: MINIO_PORT,
  useSSL: MINIO_USE_SSL,
  accessKey: MINIO_ACCESS_KEY,
  secretKey: MINIO_SECRET_KEY,
});

/**
 * Ensures all required buckets exist in MinIO.
 * Creates them automatically if missing.
 */
export async function ensureBucketsExist(): Promise<void> {
  for (const bucket of BUCKETS) {
    const exists = await minioClient.bucketExists(bucket).catch(() => false);
    if (!exists) {
      console.log(`[MinIO] Creating bucket: ${bucket}`);
      await minioClient.makeBucket(bucket, 'us-east-1');
    }
  }
  console.log('[MinIO] Buckets verified and ready:', BUCKETS.join(', '));
}

/**
 * Uploads a file to MinIO.
 * @param bucket - Target bucket name.
 * @param objectName - Path/filename to store under.
 * @param fileBuffer - The file buffer or readable stream.
 * @param meta - Optional metadata.
 */
export async function uploadFile(
  bucket: string,
  objectName: string,
  fileBuffer: Buffer,
  meta: Record<string, string | number> = {}
): Promise<string> {
  // Convert metadata to ItemBucketMetadata format expected by MinIO
  await minioClient.putObject(bucket, objectName, fileBuffer, fileBuffer.length, meta);
  console.log(`[MinIO] Uploaded file: ${bucket}/${objectName}`);
  return `${bucket}/${objectName}`;
}

/**
 * Generates a presigned URL for downloading/viewing a file.
 * @param bucket - Bucket name
 * @param objectName - Object key/path
 * @param expirySeconds - How long the URL should be valid (default: 24 hours)
 */
export async function getPresignedUrl(
  bucket: string,
  objectName: string,
  expirySeconds: number = 86400
): Promise<string> {
  return await minioClient.presignedGetObject(bucket, objectName, expirySeconds);
}

/**
 * Deletes a file from MinIO.
 * @param bucket - Bucket name
 * @param objectName - Object key/path
 */
export async function deleteFile(bucket: string, objectName: string): Promise<void> {
  await minioClient.removeObject(bucket, objectName);
  console.log(`[MinIO] Deleted file: ${bucket}/${objectName}`);
}
