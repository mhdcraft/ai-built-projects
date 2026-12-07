// Error codes and their HTTP status. Persian messages live on each side
// (server/src/errors/messages.fa.ts, client/src/lib/messages.fa.ts); the code is the contract.
// Response shape: { error: { code, message, fields? } }

export const ERROR_STATUS = {
  VALIDATION_ERROR: 400,
  INVALID_IMAGE: 400,
  OTP_INVALID: 400,
  RESET_TOKEN_INVALID: 400,
  VERIFY_TOKEN_INVALID: 400,

  UNAUTHORIZED: 401,

  FORBIDDEN: 403,
  ACCOUNT_PENDING: 403,
  ACCOUNT_REJECTED: 403,
  EMAIL_NOT_VERIFIED: 403,

  NOT_FOUND: 404,
  TELEGRAM_NOT_LINKED: 404,

  DUPLICATE_TITLE: 409,
  DUPLICATE_SKU: 409,
  DUPLICATE_NAME: 409,
  DUPLICATE_EMAIL: 409,
  TELEGRAM_ALREADY_LINKED: 409,
  PASSWORD_REQUIRED: 409,
  INSUFFICIENT_STOCK: 409,
  PRODUCT_ARCHIVED: 409,
  SUPPLIER_ARCHIVED: 409,
  UNIT_LOCKED: 409,

  OTP_EXPIRED: 410,

  OTP_LOCKED: 429,
  RATE_LIMITED: 429,

  INTERNAL_ERROR: 500,
} as const satisfies Record<string, number>;

export type ErrorCode = keyof typeof ERROR_STATUS;

export const ERROR_CODES = Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]];

export function isErrorCode(code: string): code is ErrorCode {
  return Object.hasOwn(ERROR_STATUS, code);
}
