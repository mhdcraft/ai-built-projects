import {
  archivedProductDto,
  productDto,
  type ArchivedProductDto,
  type ProductDto,
  type Role,
  type Unit,
} from '@inv/shared';
import type { Types } from 'mongoose';
import { decimalToNumber } from '../../lib/decimal.js';
import { stockStatusOf } from '../../lib/stock-status.js';

/** A product with its category and default supplier populated. */
export interface ProductView {
  _id: Types.ObjectId;
  title: string;
  sku: string;
  description?: string | null;
  category: { _id: Types.ObjectId; title: string };
  supplier?: { _id: Types.ObjectId; name: string; isArchived: boolean } | null;
  unit: Unit;
  price: number;
  costPrice?: number | null;
  quantity?: Types.Decimal128 | null;
  imageUrl?: string | null;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** A product from the Archived list, with who archived it populated. */
export interface ArchivedProductView extends ProductView {
  archivedAt: Date;
  archivedBy: { _id: Types.ObjectId; name: string };
}

export interface SerializeContext {
  /** Current low-stock threshold from Settings. */
  threshold: number;
  hasMovements: boolean;
}

/** Every product response goes through here: Decimal128 → number, computed fields, role-aware. */
export function serializeProduct(doc: ProductView, role: Role, ctx: SerializeContext): ProductDto {
  const quantity = decimalToNumber(doc.quantity);
  return productDto.parse({
    _id: doc._id.toString(),
    title: doc.title,
    sku: doc.sku,
    description: doc.description ?? '',
    category: { _id: doc.category._id.toString(), title: doc.category.title },
    supplier: doc.supplier
      ? { _id: doc.supplier._id.toString(), name: doc.supplier.name, isArchived: doc.supplier.isArchived }
      : null,
    unit: doc.unit,
    price: doc.price,
    // Left out entirely (not null) for Staff.
    ...(role === 'admin' && { costPrice: doc.costPrice ?? 0 }),
    quantity,
    stockStatus: stockStatusOf(quantity, ctx.threshold),
    imageUrl: doc.imageUrl ?? null,
    hasMovements: ctx.hasMovements,
    isArchived: doc.isArchived,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
}

export function serializeArchivedProduct(
  doc: ArchivedProductView,
  role: Role,
  ctx: SerializeContext,
): ArchivedProductDto {
  return archivedProductDto.parse({
    ...serializeProduct(doc, role, ctx),
    archivedAt: doc.archivedAt.toISOString(),
    archivedBy: { _id: doc.archivedBy._id.toString(), name: doc.archivedBy.name },
  });
}
