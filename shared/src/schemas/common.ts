import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, UNITS, WHOLE_NUMBER_UNITS, type Unit } from '../enums.js';
import { ERROR_CODES } from '../errors.js';

// ---------------------------------------------------------------------------
// Input normalisation
// ---------------------------------------------------------------------------

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Persian and Arabic-Indic digits → Latin. Leaves every other character alone. */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/** Like `toLatinDigits`, and also drops thousands separators and turns «٫» into a decimal point. */
export function toLatinNumber(value: string): string {
  return toLatinDigits(value)
    .replace(/٫/g, '.')
    .replace(/[٬,\s]/g, '');
}

/**
 * Wraps a number schema so string input (forms, multipart, query strings) is normalised to Latin
 * digits and converted before validation. Empty strings become `undefined` so `.optional()` works.
 */
export function numberFromInput<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => {
    if (typeof value !== 'string') return value;
    const normalised = toLatinNumber(value);
    return normalised === '' ? undefined : Number(normalised);
  }, schema);
}

/** `'true'`/`'false'` strings (multipart, query) → boolean. */
export function booleanFromInput<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  }, schema);
}

/** Empty string → `undefined`, so blank optional form fields are simply left out. */
export function blankAsUndefined<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema,
  );
}

/** Query values that may come once (`?type=a`), repeated (`?type=a&type=b`) or comma-separated. */
export function listFromQuery<T extends z.ZodType>(item: T) {
  return z.preprocess((value) => {
    if (value === undefined || value === '') return undefined;
    const list = Array.isArray(value) ? value : [value];
    return list.flatMap((v) => (typeof v === 'string' ? v.split(',') : [v])).filter((v) => v !== '');
  }, z.array(item).min(1).optional());
}

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/** A MongoDB ObjectId as a 24-character hex string. */
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'شناسه نامعتبر است');

/** `:id` route params. */
export const idParams = z.object({ id: objectId });

/** Whole Toman, never negative. */
export const toman = numberFromInput(
  z.number({ error: 'مبلغ را وارد کنید' }).int('مبلغ باید عدد صحیح باشد').min(0, 'مبلغ نمی‌تواند منفی باشد'),
);

/** Email: trimmed and lowercased before the format check. */
export const email = z
  .string({ error: 'ایمیل را وارد کنید' })
  .trim()
  .toLowerCase()
  .pipe(z.email('ایمیل معتبر نیست'));

/** Optional free text: trimmed, with a max length. An empty string is kept so PATCH can clear a field. */
export function optionalText(max: number) {
  return z.string().trim().max(max, `حداکثر ${max} کارکتر مجاز است`).optional();
}

/** Required text with min and max length, trimmed. */
export function requiredText(min: number, max: number) {
  return z
    .string({ error: 'این فیلد الزامی است' })
    .trim()
    .min(min, `حداقل ${min} کارکتر لازم است`)
    .max(max, `حداکثر ${max} کارکتر مجاز است`);
}

/**
 * Folds Arabic look-alike letters (ي ك) into the Persian ones (ی ک) and collapses whitespace, so
 * names that look the same are the same. A collation index only folds Latin case.
 */
export function normalizePersianText(value: string): string {
  return value.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ').trim();
}

/** Required unique-name text (category title, supplier name): normalised, then length-checked. */
export function uniqueNameText(min: number, max: number) {
  return z
    .string({ error: 'این فیلد الزامی است' })
    .transform(normalizePersianText)
    .pipe(requiredText(min, max));
}

/** ISO 8601 date-time string (UTC), as the API sends and accepts dates. */
export const isoDate = z.iso.datetime({ offset: true, error: 'تاریخ نامعتبر است' });

/** An ISO date that is not in the future (1 minute of clock skew allowed). */
export const pastOrNowDate = isoDate.refine((v) => Date.parse(v) <= Date.now() + 60_000, {
  message: 'تاریخ نمی‌تواند در آینده باشد',
});

// ---------------------------------------------------------------------------
// Units and quantities
// ---------------------------------------------------------------------------

export const unitSchema = z.enum(UNITS);

/** True when `value` has at most `places` decimal places (tolerant of float noise like 2.25 * 100). */
export function hasMaxDecimals(value: number, places: number): boolean {
  const scaled = value * 10 ** places;
  return Math.abs(scaled - Math.round(scaled)) < 1e-9;
}

/** True when `value` has the precision `unit` allows: whole for pcs and box, ≤ 2 decimals for kg. */
export function fitsUnitPrecision(value: number, unit: Unit): boolean {
  return WHOLE_NUMBER_UNITS.includes(unit) ? Number.isInteger(value) : hasMaxDecimals(value, 2);
}

export function unitPrecisionMessage(unit: Unit): string {
  return WHOLE_NUMBER_UNITS.includes(unit) ? 'مقدار باید عدد صحیح باشد' : 'حداکثر دو رقم اعشار مجاز است';
}

/**
 * Quantity with the precision of `unit`. Does not check sign: chain `.positive()` style rules with
 * the helpers below, or use `positiveQuantityForUnit` / `nonNegativeQuantityForUnit`.
 */
export function quantityForUnit(unit: Unit) {
  return numberFromInput(
    z
      .number({ error: 'مقدار را وارد کنید' })
      .refine((v) => fitsUnitPrecision(v, unit), unitPrecisionMessage(unit)),
  );
}

export function positiveQuantityForUnit(unit: Unit) {
  return numberFromInput(
    z
      .number({ error: 'مقدار را وارد کنید' })
      .positive('مقدار باید بیشتر از صفر باشد')
      .refine((v) => fitsUnitPrecision(v, unit), unitPrecisionMessage(unit)),
  );
}

export function nonNegativeQuantityForUnit(unit: Unit) {
  return numberFromInput(
    z
      .number({ error: 'مقدار را وارد کنید' })
      .min(0, 'مقدار نمی‌تواند منفی باشد')
      .refine((v) => fitsUnitPrecision(v, unit), unitPrecisionMessage(unit)),
  );
}

/**
 * A quantity when the unit is not known yet (request bodies validated before the product is loaded):
 * at most 2 decimals. The server re-checks against the product's unit with `fitsUnitPrecision`.
 */
export const anyUnitQuantity = numberFromInput(
  z
    .number({ error: 'مقدار را وارد کنید' })
    .refine((v) => hasMaxDecimals(v, 2), 'حداکثر دو رقم اعشار مجاز است'),
);

// ---------------------------------------------------------------------------
// Pagination, references, envelopes
// ---------------------------------------------------------------------------

const pageSize = numberFromInput(
  z
    .number()
    .int()
    .refine((v) => (PAGE_SIZES as readonly number[]).includes(v), {
      message: `اندازه صفحه باید یکی از ${PAGE_SIZES.join('، ')} باشد`,
    }),
);

/** Query params shared by every paginated list. Query strings arrive as text, so values are coerced. */
export const paginationQuery = z.object({
  page: numberFromInput(z.number().int().min(1)).default(1),
  limit: pageSize.default(DEFAULT_PAGE_SIZE),
});
export type PaginationQuery = z.infer<typeof paginationQuery>;

/**
 * `sort` param: the field to sort by, limited to the given fields. Pair it with `sortOrderParam`.
 * Example: `sortParam(['price', 'createdAt'], 'createdAt')` accepts `?sort=price`.
 */
export function sortParam<const F extends string>(fields: readonly [F, ...F[]], fallback: F) {
  return z.enum(fields).default(fallback);
}

/** `order` param: `asc` or `desc`. Example: `sortOrderParam('desc')` accepts `?order=asc`. */
export function sortOrderParam(fallback: 'asc' | 'desc') {
  return z.enum(['asc', 'desc']).default(fallback);
}
export type SortOrder = 'asc' | 'desc';

/** Search box value: trimmed, blank → undefined. */
export const searchParam = blankAsUndefined(z.string().trim().max(100).optional());

/** Response envelope of every paginated list. */
export function paginated<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    page: z.number().int().min(1),
    limit: z.number().int(),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  });
}

/** `{ _id, name }`: who did something (createdBy, archivedBy, …). */
export const userRef = z.object({ _id: objectId, name: z.string() });
export type UserRef = z.infer<typeof userRef>;

/** Neutral success body for endpoints that return nothing else. */
export const okResponse = z.object({ ok: z.literal(true) });

/** Error response body: `{ error: { code, message, fields? } }`. */
export const errorResponse = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponse>;
