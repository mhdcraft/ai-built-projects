import {
  movementDto,
  type MovementDto,
  type MovementType,
  type Role,
  type Unit,
  type UserRef,
} from '@inv/shared';
import type { Types } from 'mongoose';
import { decimalToNumber } from '../../lib/decimal.js';

/** A movement with its product (and category), supplier and author populated. */
export interface MovementView {
  _id: Types.ObjectId;
  product: {
    _id: Types.ObjectId;
    title: string;
    sku: string;
    unit: Unit;
    isArchived: boolean;
    category: { _id: Types.ObjectId; title: string };
  };
  type: MovementType;
  change: Types.Decimal128;
  quantityBefore: Types.Decimal128;
  quantityAfter: Types.Decimal128;
  unitPrice: number;
  unitCost: number;
  supplier?: { _id: Types.ObjectId; name: string } | null;
  customer?: string | null;
  description?: string | null;
  occurredAt: Date;
  createdBy: { _id: Types.ObjectId; name: string };
  createdAt: Date;
}

/** Every movement response goes through here. Unit cost is Admin-only. */
export function serializeMovement(doc: MovementView, role: Role): MovementDto {
  const change = decimalToNumber(doc.change);
  const { product } = doc;
  return movementDto.parse({
    _id: doc._id.toString(),
    product: {
      _id: product._id.toString(),
      title: product.title,
      sku: product.sku,
      unit: product.unit,
      isArchived: product.isArchived,
    },
    category: { _id: product.category._id.toString(), title: product.category.title },
    type: doc.type,
    change,
    quantityBefore: decimalToNumber(doc.quantityBefore),
    quantityAfter: decimalToNumber(doc.quantityAfter),
    unitPrice: doc.unitPrice,
    // Left out entirely (not null) for Staff.
    ...(role === 'admin' && { unitCost: doc.unitCost }),
    value: Math.round(Math.abs(change) * doc.unitPrice),
    supplier: doc.supplier ? { _id: doc.supplier._id.toString(), name: doc.supplier.name } : null,
    customer: doc.customer ?? '',
    description: doc.description ?? '',
    occurredAt: doc.occurredAt.toISOString(),
    createdBy: { _id: doc.createdBy._id.toString(), name: doc.createdBy.name },
    createdAt: doc.createdAt.toISOString(),
  });
}

export function serializeCreator(user: { _id: Types.ObjectId; name: string }): UserRef {
  return { _id: user._id.toString(), name: user.name };
}
