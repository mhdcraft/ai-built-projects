// Sub-PRD 04: stock movements.
import { z } from 'zod';
import { MOVEMENT_TYPES, type Unit } from '../enums.js';
import { categoryRef } from './category.js';
import {
  anyUnitQuantity,
  blankAsUndefined,
  fitsUnitPrecision,
  isoDate,
  listFromQuery,
  objectId,
  optionalText,
  paginated,
  paginationQuery,
  pastOrNowDate,
  toman,
  unitPrecisionMessage,
  userRef,
} from './common.js';
import { productDto, productRef } from './product.js';

export const movementTypeSchema = z.enum(MOVEMENT_TYPES);

const positiveQuantity = anyUnitQuantity.refine((v) => v > 0, 'مقدار باید بیشتر از صفر باشد');
const description = optionalText(300);

/** Receive: adds stock. `unitCost` is Admin-only (Staff's value is ignored); `supplier` defaults to the product's. */
export const receiveMovementSchema = z.object({
  type: z.literal('receive'),
  quantity: positiveQuantity,
  supplier: blankAsUndefined(objectId.optional()),
  unitCost: toman.optional(),
  occurredAt: blankAsUndefined(pastOrNowDate.optional()),
  description,
});

/** Ship: removes stock; refused with `INSUFFICIENT_STOCK` above current stock. */
export const shipMovementSchema = z.object({
  type: z.literal('ship'),
  quantity: positiveQuantity,
  customer: optionalText(100),
  occurredAt: blankAsUndefined(pastOrNowDate.optional()),
  description,
});

/** Inline +/− adjustment: signed net change, never 0. Always recorded now. */
export const adjustmentMovementSchema = z.object({
  type: z.literal('adjustment'),
  change: anyUnitQuantity.refine((v) => v !== 0, 'تغییر نمی‌تواند صفر باشد'),
  description,
});

/** POST /products/:id/movements. `initial` is only created by product create, never posted. */
export const movementCreateSchema = z.discriminatedUnion('type', [
  receiveMovementSchema,
  shipMovementSchema,
  adjustmentMovementSchema,
]);
export type MovementCreateInput = z.infer<typeof movementCreateSchema>;

/** The amount a movement input changes stock by (signed). */
export function movementChange(input: MovementCreateInput): number {
  switch (input.type) {
    case 'receive':
      return input.quantity;
    case 'ship':
      return -input.quantity;
    case 'adjustment':
      return input.change;
  }
}

function checkUnitPrecision(unit: Unit) {
  return (v: MovementCreateInput, ctx: z.RefinementCtx) => {
    const field = v.type === 'adjustment' ? 'change' : 'quantity';
    if (!fitsUnitPrecision(Math.abs(movementChange(v)), unit)) {
      ctx.addIssue({ code: 'custom', path: [field], message: unitPrecisionMessage(unit) });
    }
  };
}

/**
 * `movementCreateSchema` plus the precision rule of the product's unit. Use it on the server after
 * loading the product; the Receive and Ship forms use the single-type versions below.
 */
export function movementCreateSchemaFor(unit: Unit) {
  return movementCreateSchema.superRefine(checkUnitPrecision(unit));
}

export function receiveMovementSchemaFor(unit: Unit) {
  return receiveMovementSchema.superRefine(checkUnitPrecision(unit));
}

export function shipMovementSchemaFor(unit: Unit) {
  return shipMovementSchema.superRefine(checkUnitPrecision(unit));
}

export const movementDto = z.object({
  _id: objectId,
  product: productRef,
  category: categoryRef,
  type: movementTypeSchema,
  change: z.number(),
  quantityBefore: z.number(),
  quantityAfter: z.number(),
  unitPrice: z.number().int(),
  /** Admin only: left out for Staff. */
  unitCost: z.number().int().optional(),
  /** |change| × unitPrice, in Toman. */
  value: z.number().int(),
  supplier: z.object({ _id: objectId, name: z.string() }).nullable(),
  customer: z.string(),
  description: z.string(),
  occurredAt: isoDate,
  createdBy: userRef,
  createdAt: isoDate,
});
export type MovementDto = z.infer<typeof movementDto>;

/** Response of POST /products/:id/movements. */
export const movementResultDto = z.object({ movement: movementDto, product: productDto });
export type MovementResultDto = z.infer<typeof movementResultDto>;

/** GET /movements: global log, newest first by `occurredAt`. */
export const movementsQuerySchema = paginationQuery
  .extend({
    type: listFromQuery(movementTypeSchema),
    product: blankAsUndefined(objectId.optional()),
    category: blankAsUndefined(objectId.optional()),
    supplier: blankAsUndefined(objectId.optional()),
    createdBy: blankAsUndefined(objectId.optional()),
    from: blankAsUndefined(isoDate.optional()),
    to: blankAsUndefined(isoDate.optional()),
  })
  .refine((v) => !v.from || !v.to || Date.parse(v.from) <= Date.parse(v.to), {
    message: 'تاریخ شروع باید قبل از تاریخ پایان باشد',
    path: ['to'],
  });
export type MovementsQuery = z.infer<typeof movementsQuerySchema>;

/** GET /products/:id/movements: newest first. */
export const productMovementsQuerySchema = paginationQuery;
export type ProductMovementsQuery = z.infer<typeof productMovementsQuerySchema>;

/** GET /movements/creators: everyone who has recorded a movement, for the «Created by» filter. */
export const movementCreatorsDto = z.array(userRef);
export type MovementCreatorsDto = z.infer<typeof movementCreatorsDto>;

export const movementsListDto = paginated(movementDto);
export type MovementsListDto = z.infer<typeof movementsListDto>;
