import { ERROR_STATUS, type ErrorCode } from '@inv/shared/errors';
import { ERROR_MESSAGES_FA } from './messages.fa.js';

export interface AppErrorOptions {
  /** Field name → Persian message, for form errors. */
  fields?: Record<string, string>;
  /** Overrides the default Persian message for the code. */
  message?: string;
}

/** An expected error. The HTTP status comes from the shared code map. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fields: Record<string, string> | undefined;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    super(options.message ?? ERROR_MESSAGES_FA[code]);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.fields = options.fields;
  }
}
