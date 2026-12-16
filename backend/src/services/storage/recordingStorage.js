import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { AppError } from '../../utils/AppError.js';

const ALLOWED_MIME_TYPES = new Set(['video/webm', 'video/mp4']);
const MAX_RECORDING_BYTES = 50 * 1024 * 1024;

export function getStorageMode() {
  return process.env.RECORDING_STORAGE_MODE || 'disabled';
}

export async function saveRecording({ mimeType, dataBase64 }) {
  const mode = getStorageMode();
  if (mode !== 'local') {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Assessment recording storage is not configured on this server'
    );
  }

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported recording mimeType');
  }

  const buffer = Buffer.from(dataBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_RECORDING_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Recording size is invalid or exceeds 50MB limit');
  }

  const baseDir = path.resolve(process.env.RECORDING_LOCAL_DIR || './storage/recordings');
  await fs.mkdir(baseDir, { recursive: true });

  const ext = mimeType === 'video/mp4' ? 'mp4' : 'webm';
  const storageKey = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(baseDir, path.basename(storageKey));

  await fs.writeFile(fullPath, buffer);
  return { storageKey, sizeBytes: buffer.length };
}

export async function readRecording(storageKey) {
  const mode = getStorageMode();
  if (mode !== 'local') {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Assessment recording storage is not configured on this server'
    );
  }

  const baseDir = path.resolve(process.env.RECORDING_LOCAL_DIR || './storage/recordings');
  const fullPath = path.join(baseDir, path.basename(storageKey));

  try {
    return await fs.readFile(fullPath);
  } catch {
    throw new AppError(404, 'NOT_FOUND', 'Recording file not found in storage');
  }
}
