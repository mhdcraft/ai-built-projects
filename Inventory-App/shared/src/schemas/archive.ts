// Sub-PRD 05: archive and restore products and suppliers.
import { z } from 'zod';
import { isoDate, paginated, paginationQuery, searchParam, userRef } from './common.js';
import { productDto } from './product.js';
import { supplierDto } from './supplier.js';

const archiveInfo = {
  archivedAt: isoDate,
  archivedBy: userRef,
};

export const archivedProductDto = productDto.extend(archiveInfo);
export type ArchivedProductDto = z.infer<typeof archivedProductDto>;

export const archivedSupplierDto = supplierDto.extend(archiveInfo);
export type ArchivedSupplierDto = z.infer<typeof archivedSupplierDto>;

/** GET /products/archived: newest archived first. */
export const archivedProductsQuerySchema = paginationQuery.extend({ search: searchParam });
export type ArchivedProductsQuery = z.infer<typeof archivedProductsQuerySchema>;

/** GET /suppliers/archived: newest archived first. */
export const archivedSuppliersQuerySchema = paginationQuery;
export type ArchivedSuppliersQuery = z.infer<typeof archivedSuppliersQuerySchema>;

/** URL state of the Archived page: the open tab plus that tab's query. */
export const archivedPageQuerySchema = archivedProductsQuerySchema.extend({
  tab: z.enum(['products', 'suppliers']).default('products'),
});
export type ArchivedPageQuery = z.infer<typeof archivedPageQuerySchema>;

export const archivedProductsListDto = paginated(archivedProductDto);
export const archivedSuppliersListDto = paginated(archivedSupplierDto);
