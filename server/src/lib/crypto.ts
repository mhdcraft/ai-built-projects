import { randomBytes } from 'node:crypto';

// Hex rather than base64: safe unquoted in .env and within Telegram's webhook secret alphabet.
export function generateSecret(byteLength = 32): string {
  return randomBytes(byteLength).toString('hex');
}
