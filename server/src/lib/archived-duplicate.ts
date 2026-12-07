import type { ErrorCode } from '@inv/shared';
import { AppError } from '../errors/app-error.js';
import { isDuplicateKeyError } from '../middleware/error-handler.js';

const HINTS = {
  title: { code: 'DUPLICATE_TITLE', message: 'این عنوان متعلق به یک کالای بایگانی‌شده است' },
  sku: { code: 'DUPLICATE_SKU', message: 'این کد متعلق به یک کالای بایگانی‌شده است' },
  name: { code: 'DUPLICATE_NAME', message: 'این نام متعلق به یک تأمین‌کننده بایگانی‌شده است' },
} satisfies Record<string, { code: ErrorCode; message: string }>;

type UniqueField = keyof typeof HINTS;

/** The collation of the unique indexes: a clash ignores letter case. */
export const UNIQUE_COLLATION = { locale: 'en', strength: 2 } as const;

/**
 * Archived items still reserve their title, SKU and name but show in no active list, so a clash with
 * one says where it is. Always throws: the hint, or else the original error.
 */
export async function rethrowWithArchivedHint(
  error: unknown,
  values: Partial<Record<UniqueField, string>>,
  isArchivedValue: (filter: Partial<Record<UniqueField, string>>) => PromiseLike<unknown>,
): Promise<never> {
  if (isDuplicateKeyError(error)) {
    // `keyValue` holds collation keys, not text, so the value is taken from the input.
    const field = Object.keys(error.keyPattern ?? {}).find((key): key is UniqueField => key in HINTS);
    const value = field && values[field];
    if (field && value !== undefined && (await isArchivedValue({ [field]: value }))) {
      const { code, message } = HINTS[field];
      throw new AppError(code, { message, fields: { [field]: message } });
    }
  }
  throw error;
}
