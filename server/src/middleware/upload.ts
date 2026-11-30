import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const resolvedUploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'awaaz-uploads')
  : path.resolve(process.cwd(), env.UPLOAD_DIR);
fs.mkdirSync(resolvedUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, resolvedUploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || '.bin';
    const randomName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, randomName);
  },
});

export const uploadEvidenceMiddleware = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 4,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, 'Only JPEG, PNG, and WEBP image attachments are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export function getUploadDir(): string {
  return resolvedUploadDir;
}
