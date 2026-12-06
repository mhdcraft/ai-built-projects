import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where uploaded files live on disk; the app serves it statically at `/uploads`. */
export const UPLOADS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
