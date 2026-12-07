import { UNIT_LABELS_FA, toLatinDigits, type Unit } from '@inv/shared';
import { format as formatJalaliDate } from 'date-fns-jalali';

export { toLatinDigits };

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Latin digits → Persian digits. Every other character is left alone. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

const numberFormatters = new Map<number, Intl.NumberFormat>();

/** Persian digits with «٬» thousands separators, e.g. 12500 → «۱۲٬۵۰۰». */
export function formatNumber(value: number, maxFractionDigits = 0): string {
  let formatter = numberFormatters.get(maxFractionDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: maxFractionDigits });
    numberFormatters.set(maxFractionDigits, formatter);
  }
  return formatter.format(value);
}

/** Whole Toman: «۱۲٬۵۰۰ تومان». */
export function formatToman(value: number): string {
  return `${formatNumber(Math.round(value))} تومان`;
}

/** Quantity with its unit label: «۱۲ عدد», «۲٫۵ کیلوگرم». kg keeps up to 2 decimals. */
export function formatQuantity(value: number, unit: Unit): string {
  return `${formatNumber(value, unit === 'kg' ? 2 : 0)} ${UNIT_LABELS_FA[unit]}`;
}

export interface FormatJalaliOptions {
  /** Include «HH:mm». Default true. */
  withTime?: boolean;
}

/** ISO UTC date → Jalali in local time with Persian digits: «۱۴۰۵/۰۹/۰۲ ۱۴:۳۰». */
export function formatJalali(value: string | Date, { withTime = true }: FormatJalaliOptions = {}): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return toPersianDigits(formatJalaliDate(date, withTime ? 'yyyy/MM/dd HH:mm' : 'yyyy/MM/dd'));
}

const compactFormatter = new Intl.NumberFormat('fa-IR', { notation: 'compact', maximumFractionDigits: 1 });

/** Short form for chart axes and labels: «۴۳ میلیون». */
export function formatCompact(value: number): string {
  // Isolated right-to-left: inside a left-to-right plot the word would otherwise come before the number.
  return `⁧${compactFormatter.format(value)}⁩`;
}

/** A `YYYY-MM-DD` calendar day → Jalali «۰۹/۱۶», or «۱۴۰۵/۰۹/۱۶» with the year. */
export function formatJalaliDay(day: string, { withYear = false }: { withYear?: boolean } = {}): string {
  // Noon, so no time zone can push the day into the one before or after.
  return toPersianDigits(formatJalaliDate(new Date(`${day}T12:00:00`), withYear ? 'yyyy/MM/dd' : 'MM/dd'));
}
