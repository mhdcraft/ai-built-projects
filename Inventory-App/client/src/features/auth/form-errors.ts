import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-client';

/**
 * Maps `error.fields` onto the matching form fields. Returns true when at least one field took an
 * error; otherwise the caller decides (inline message or toast).
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError) || !error.fields) return false;
  let applied = false;
  for (const [name, message] of Object.entries(error.fields)) {
    if ((knownFields as readonly string[]).includes(name)) {
      setError(name as Path<T>, { message });
      applied = true;
    }
  }
  return applied;
}

/** Fallback for errors that are not tied to a field. */
export function toastError(error: unknown): void {
  toast.error(error instanceof Error ? error.message : 'خطای غیرمنتظره‌ای رخ داد؛ دوباره تلاش کنید');
}
