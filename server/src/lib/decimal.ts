import { Types } from 'mongoose';

/** Decimal128 (how quantities are stored) → plain number (how the API returns them). */
export function decimalToNumber(value: Types.Decimal128 | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value.toString());
}

/** Quantities carry at most 2 decimals; fixing them here keeps float noise out of the database. */
export function numberToDecimal(value: number): Types.Decimal128 {
  return Types.Decimal128.fromString(value.toFixed(2));
}
