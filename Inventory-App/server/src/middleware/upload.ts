import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from '@inv/shared';
import type { RequestHandler } from 'express';
import multer, { MulterError } from 'multer';
import { AppError } from '../errors/app-error.js';

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = (IMAGE_MIME_TYPES as readonly string[]).includes(file.mimetype);
    if (allowed) callback(null, true);
    else callback(new AppError('INVALID_IMAGE'));
  },
}).single('image');

/**
 * Parses a multipart product form: text fields land in `req.body`, the optional `image` file in
 * `req.file` (memory, never on disk). Too large or wrong type → `INVALID_IMAGE`.
 */
export const uploadProductImage: RequestHandler = (req, res, next) => {
  parser(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof MulterError) {
      return next(new AppError(err.code === 'LIMIT_FILE_SIZE' ? 'INVALID_IMAGE' : 'VALIDATION_ERROR'));
    }
    next(err);
  });
};
