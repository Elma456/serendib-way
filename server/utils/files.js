import fs from 'fs';
import { writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { del, put } from '@vercel/blob';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// the tests point this at a temporary folder
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');

const hasBlobToken = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const isBlobUrl = (value) =>
  typeof value === 'string' && /^https:\/\/[^/]*blob\.vercel-storage\.com\//i.test(value);

if (!process.env.VERCEL && !hasBlobToken() && !fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Saves an uploaded image either to Vercel Blob (when BLOB_READ_WRITE_TOKEN is set)
 * or to the local uploads directory for local development and tests.
 */
export const saveUpload = async (filename, buffer, contentType) => {
  if (hasBlobToken()) {
    const blob = await put(`uploads/${filename}`, buffer, {
      access: 'public',
      contentType,
    });
    return blob.url;
  }

  if (process.env.VERCEL) {
    const err = new Error('Image uploads require BLOB_READ_WRITE_TOKEN to be configured on Vercel.');
    err.status = 503;
    throw err;
  }

  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
};

/**
 * Deletes files we uploaded (either local /uploads/... files or Vercel Blob URLs).
 * Anything else (such as /images/... that belongs to the frontend) is left alone.
 */
export const deleteUploads = (paths = []) => {
  const blobUrls = [];
  paths.forEach((p) => {
    if (typeof p !== 'string') return;
    if (isBlobUrl(p)) {
      blobUrls.push(p);
    } else if (/^\/?uploads\//.test(p)) {
      fs.unlink(path.join(UPLOAD_DIR, path.basename(p)), () => {}); // ignore errors
    }
  });

  if (blobUrls.length && hasBlobToken()) {
    del(blobUrls).catch(() => {}); // ignore errors
  }
};
