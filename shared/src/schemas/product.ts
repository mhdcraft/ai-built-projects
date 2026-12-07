// Sub-PRD 03 (products), plus `initialQuantity` from sub-PRD 04.
// Create and edit are multipart/form-data: every field may arrive as a string, so numbers are coerced.
// The image file is handled by Multer, not by these schemas.
import { z } from 'zod';
import { STOCK_STATUSES } from '../enums.js';
import { categoryRef } from './category.js';
import {
  blankAsUndefined,
  fitsUnitPrecision,
  isoDate,
  numberFromInput,
  objectId,
  optionalText,
  paginated,
  paginationQuery,
  searchParam,
  sortOrderParam,
  sortParam,
  toman,
  unitPrecisionMessage,
  uniqueNameText,
  unitSchema,
} from './common.js';
import { productSupplierRef, supplierFilter, supplierIdInput } from './supplier.js';

/** 3–30 Latin letters, digits and hyphens, stored uppercase. */
export const skuSchema = z
  .string({ error: 'کد کالا را وارد کنید' })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,30}$/, 'کد کالا باید ۳ تا ۳۰ نویسه از حروف لاتین، رقم و خط تیره باشد');

export const stockStatusSchema = z.enum(STOCK_STATUSES);

const productFields = {
  // Persian look-alike letters are folded so «ي» and «ی» cannot create two products with one title.
  title: uniqueNameText(2, 100),
  sku: skuSchema,
  description: optionalText(1000),
  category: objectId,
  /** Default supplier; must be active. null clears it. */
  supplier: supplierIdInput,
  unit: unitSchema.default('pcs'),
  price: toman,
  /** Admin only. Ignored by the server when sent by Staff. */
  costPrice: toman.optional(),
};

/** POST /products. `initialQuantity` > 0 creates an `initial` movement (sub-PRD 04). */
export const productCreateSchema = z
  .object({
    ...productFields,
    // The default sits inside, so a cleared form field means 0 too.
    initialQuantity: numberFromInput(
      z.number({ error: 'مقدار را وارد کنید' }).min(0, 'مقدار نمی‌تواند منفی باشد').default(0),
    ),
  })
  .superRefine((v, ctx) => {
    if (!fitsUnitPrecision(v.initialQuantity, v.unit)) {
      ctx.addIssue({ code: 'custom', path: ['initialQuantity'], message: unitPrecisionMessage(v.unit) });
    }
  });
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

/**
 * PATCH /products/:id. Strict: unknown keys (including `quantity` and `initialQuantity`) are a
 * `VALIDATION_ERROR`, because quantity only changes through movements.
 */
export const productUpdateSchema = z.strictObject({
  title: productFields.title.optional(),
  sku: skuSchema.optional(),
  description: productFields.description,
  category: objectId.optional(),
  supplier: supplierIdInput,
  /** Refused with `UNIT_LOCKED` once the product has movements. */
  unit: unitSchema.optional(),
  price: toman.optional(),
  costPrice: toman.optional(),
});
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

/** GET /products: active products only. */
export const productsQuerySchema = paginationQuery.extend({
  search: searchParam,
  category: blankAsUndefined(objectId.optional()),
  supplier: supplierFilter,
  stockStatus: blankAsUndefined(stockStatusSchema.optional()),
  sort: sortParam(['quantity', 'price', 'createdAt'], 'createdAt'),
  order: sortOrderParam('desc'),
});
export type ProductsQuery = z.infer<typeof productsQuerySchema>;

export const productDto = z.object({
  _id: objectId,
  title: z.string(),
  sku: z.string(),
  description: z.string(),
  category: categoryRef,
  supplier: productSupplierRef.nullable(),
  unit: unitSchema,
  price: z.number().int(),
  /** Admin only: left out (not null) for Staff. */
  costPrice: z.number().int().optional(),
  quantity: z.number(),
  stockStatus: stockStatusSchema,
  imageUrl: z.string().nullable(),
  /** True once any movement exists; the unit is then locked. */
  hasMovements: z.boolean(),
  isArchived: z.boolean(),
  createdAt: isoDate,
  updatedAt: isoDate,
});
export type ProductDto = z.infer<typeof productDto>;

export const productsListDto = paginated(productDto);
export type ProductsListDto = z.infer<typeof productsListDto>;

/** GET /products/next-sku */
export const nextSkuDto = z.object({ sku: skuSchema });
export type NextSkuDto = z.infer<typeof nextSkuDto>;

/** `{ _id, title, sku, unit, isArchived }` as embedded in movements. */
export const productRef = z.object({
  _id: objectId,
  title: z.string(),
  sku: z.string(),
  unit: unitSchema,
  isArchived: z.boolean(),
});
export type ProductRef = z.infer<typeof productRef>;

export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
