import { createHash, randomBytes, randomInt } from 'node:crypto';

// Hex rather than base64: safe unquoted in .env and within Telegram's webhook secret alphabet.
export function generateSecret(byteLength = 32): string {
  return randomBytes(byteLength).toString('hex');
}

/** A one-time token for links; only its hash is stored. */
export function randomToken(byteLength = 32): string {
  return randomBytes(byteLength).toString('base64url');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** A 6-digit one-time code, leading zeros kept. */
export function randomCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}
