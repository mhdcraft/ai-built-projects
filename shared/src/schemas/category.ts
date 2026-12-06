// Sub-PRD 02: categories (cannot be deleted or archived).
import { z } from 'zod';
import { isoDate, objectId, optionalText, uniqueNameText } from './common.js';

export const categoryCreateSchema = z.object({
  title: uniqueNameText(2, 50),
  description: optionalText(300),
});
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;

/** PATCH /categories/:id. An empty `description` clears it. */
export const categoryUpdateSchema = categoryCreateSchema.partial();
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;

export const categoryDto = z.object({
  _id: objectId,
  title: z.string(),
  description: z.string(),
  /** Active (non-archived) products in this category. */
  productCount: z.number().int().min(0),
  createdAt: isoDate,
  updatedAt: isoDate,
});
export type CategoryDto = z.infer<typeof categoryDto>;

/** GET /categories: the whole list, not paginated. */
export const categoriesListDto = z.array(categoryDto);
export type CategoriesListDto = z.infer<typeof categoriesListDto>;

/** `{ _id, title }` as embedded in products and movements. */
export const categoryRef = z.object({ _id: objectId, title: z.string() });
export type CategoryRef = z.infer<typeof categoryRef>;
