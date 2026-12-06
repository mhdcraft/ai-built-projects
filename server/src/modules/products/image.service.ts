import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { AppError } from '../../errors/app-error.js';
import { logger } from '../../lib/logger.js';
import { UPLOADS_DIR } from '../../lib/uploads.js';

const PRODUCTS_DIR = path.join(UPLOADS_DIR, 'products');
const MAX_WIDTH = 800;

const fileFor = (productId: string) => path.join(PRODUCTS_DIR, `${productId}.webp`);

/**
 * Decodes the upload and returns it as webp, at most 800 px wide. Run it before anything is written
 * so a corrupt file (right mime type, unreadable bytes) leaves nothing behind.
 */
export async function processImage(buffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .rotate() // honour the camera's orientation before the metadata is dropped
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp()
      .toBuffer();
  } catch {
    throw new AppError('INVALID_IMAGE');
  }
}

/**
 * Writes the processed image to `uploads/products/<id>.webp`, replacing any previous file, and
 * returns the URL to store. The URL carries a version so browsers fetch the new file after a replace.
 */
export async function saveImage(productId: string, processed: Buffer): Promise<string> {
  await mkdir(PRODUCTS_DIR, { recursive: true });
  await writeFile(fileFor(productId), processed);
  return `/uploads/products/${productId}.webp?v=${Date.now()}`;
}

/**
 * Deletes the product's file; a missing file is fine. A just-written file can be briefly locked
 * (antivirus, indexers on Windows), so it retries; if it still fails the leftover file is harmless
 * (nothing references it), so the error is logged instead of failing a request that already succeeded.
 */
export async function removeImage(productId: string): Promise<void> {
  try {
    await rm(fileFor(productId), { force: true, maxRetries: 5, retryDelay: 100 });
  } catch (error) {
    logger.warn({ err: error, productId }, 'Could not delete product image file');
  }
}
