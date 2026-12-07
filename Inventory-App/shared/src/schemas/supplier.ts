// Sub-PRD 02: suppliers. Archive and restore are in archive.ts (sub-PRD 05).
import { z } from 'zod';
import {
  blankAsUndefined,
  email,
  isoDate,
  objectId,
  optionalText,
  paginated,
  paginationQuery,
  searchParam,
  sortOrderParam,
  sortParam,
  toLatinDigits,
  uniqueNameText,
} from './common.js';

/** Phone stored with Latin digits; accepts Persian digits, spaces, dashes and a leading +. */
export const phone = z.preprocess(
  (v) => (typeof v === 'string' ? toLatinDigits(v).trim() : v),
  z
    .string()
    .regex(/^\+?[\d\s-]{7,20}$/, 'شماره تلفن معتبر نیست')
    .or(z.literal(''))
    .optional(),
);

/** Optional email; an empty string clears it on PATCH. */
const optionalEmail = z.union([z.literal(''), email]).optional();

export const supplierCreateSchema = z.object({
  name: uniqueNameText(2, 100),
  contactPerson: optionalText(100),
  phone,
  email: optionalEmail,
  address: optionalText(300),
  notes: optionalText(1000),
});
export type SupplierCreateInput = z.infer<typeof supplierCreateSchema>;

/** PATCH /suppliers/:id. Refused with `SUPPLIER_ARCHIVED` when the supplier is archived. */
export const supplierUpdateSchema = supplierCreateSchema.partial();
export type SupplierUpdateInput = z.infer<typeof supplierUpdateSchema>;

export const supplierDto = z.object({
  _id: objectId,
  name: z.string(),
  contactPerson: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  notes: z.string(),
  /** Active (non-archived) products whose default supplier this is. */
  productCount: z.number().int().min(0),
  isArchived: z.boolean(),
  createdAt: isoDate,
  updatedAt: isoDate,
});
export type SupplierDto = z.infer<typeof supplierDto>;

/** GET /suppliers: active suppliers only. */
export const suppliersQuerySchema = paginationQuery.extend({
  search: searchParam,
  sort: sortParam(['createdAt'], 'createdAt'),
  order: sortOrderParam('desc'),
});
export type SuppliersQuery = z.infer<typeof suppliersQuerySchema>;

export const suppliersListDto = paginated(supplierDto);
export type SuppliersListDto = z.infer<typeof suppliersListDto>;

/** GET /suppliers/options: active suppliers for searchable selects. */
export const supplierOptionDto = z.object({ _id: objectId, name: z.string() });
export type SupplierOptionDto = z.infer<typeof supplierOptionDto>;
export const supplierOptionsDto = z.array(supplierOptionDto);

/** Supplier as embedded in a product: shows the «Archived» tag when needed. */
export const productSupplierRef = z.object({ _id: objectId, name: z.string(), isArchived: z.boolean() });
export type ProductSupplierRef = z.infer<typeof productSupplierRef>;

/** Optional supplier id in multipart forms: '' or 'null' clears it (→ null). */
export const supplierIdInput = z.preprocess(
  (v) => (v === '' || v === 'null' ? null : v),
  objectId.nullable().optional(),
);

/** Supplier filter in list queries: blank → undefined. */
export const supplierFilter = blankAsUndefined(objectId.optional());
