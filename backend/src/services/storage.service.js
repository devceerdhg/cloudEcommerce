import fs from 'fs';
import path from 'path';
import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { env } from '../config/env.js';

export const UPLOAD_DIR = path.resolve('uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

let s3Client = null;

export const isS3Enabled = () =>
  env.storageDriver === 's3' &&
  Boolean(env.s3Bucket && env.s3AccessKeyId && env.s3SecretAccessKey);

const getS3Client = () => {
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.s3Region || 'auto',
      endpoint: env.s3Endpoint || undefined,
      forcePathStyle: env.s3ForcePathStyle,
      credentials: {
        accessKeyId: env.s3AccessKeyId,
        secretAccessKey: env.s3SecretAccessKey,
      },
    });
  }
  return s3Client;
};

export const getPublicUrl = (filename) => {
  const safeName = path.basename(filename);
  if (isS3Enabled()) {
    if (env.s3PublicBaseUrl) {
      return `${env.s3PublicBaseUrl.replace(/\/+$/, '')}/${safeName}`;
    }
    return `https://${env.s3Bucket}.s3.${env.s3Region}.amazonaws.com/${safeName}`;
  }
  return `/uploads/${safeName}`;
};

/**
 * Save a processed image buffer to either S3/R2 object storage or local disk.
 * Returns { key, url, driver }.
 */
export async function saveObject({ filename, buffer, contentType = 'image/webp' }) {
  const safeName = path.basename(filename);

  if (isS3Enabled()) {
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: env.s3Bucket,
        Key: safeName,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return { key: safeName, url: getPublicUrl(safeName), driver: 's3' };
  }

  const outputPath = path.join(UPLOAD_DIR, safeName);
  await fs.promises.writeFile(outputPath, buffer);
  return { key: safeName, url: `/uploads/${safeName}`, driver: 'local' };
}

/** Delete an object from the active storage driver. */
export async function deleteObject(filename) {
  const safeName = path.basename(filename);

  if (isS3Enabled()) {
    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: env.s3Bucket,
        Key: safeName,
      })
    );
    return true;
  }

  const targetPath = path.join(UPLOAD_DIR, safeName);
  if (!fs.existsSync(targetPath)) return false;
  await fs.promises.unlink(targetPath);
  return true;
}

/** List uploaded objects from the active storage driver. */
export async function listObjects() {
  if (isS3Enabled()) {
    const res = await getS3Client().send(
      new ListObjectsV2Command({ Bucket: env.s3Bucket, MaxKeys: 1000 })
    );
    return (res.Contents || []).map((obj) => ({
      filename: obj.Key,
      url: getPublicUrl(obj.Key),
      sizeBytes: obj.Size || 0,
      format: path.extname(obj.Key || '').toLowerCase().replace('.', '') || 'img',
      createdAt: obj.LastModified || new Date(),
    }));
  }

  const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const fullPath = path.join(UPLOAD_DIR, entry.name);
    const stat = await fs.promises.stat(fullPath);
    files.push({
      filename: entry.name,
      url: `/uploads/${entry.name}`,
      sizeBytes: stat.size,
      format: path.extname(entry.name).toLowerCase().replace('.', '') || 'img',
      createdAt: stat.birthtime || stat.mtime,
    });
  }
  files.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return files;
}
