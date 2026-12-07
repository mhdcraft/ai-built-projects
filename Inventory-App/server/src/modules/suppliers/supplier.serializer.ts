import {
  archivedSupplierDto,
  supplierDto,
  supplierOptionDto,
  type ArchivedSupplierDto,
  type SupplierDto,
  type SupplierOptionDto,
} from '@inv/shared';
import type { Types } from 'mongoose';
import type { SupplierDoc } from './supplier.model.js';

type SupplierView = Omit<SupplierDoc, 'archivedAt' | 'archivedBy'>;

export function serializeSupplier(doc: SupplierView, productCount: number): SupplierDto {
  return supplierDto.parse({
    _id: doc._id.toString(),
    name: doc.name,
    contactPerson: doc.contactPerson ?? '',
    phone: doc.phone ?? '',
    email: doc.email ?? '',
    address: doc.address ?? '',
    notes: doc.notes ?? '',
    productCount,
    isArchived: doc.isArchived,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
}

export function serializeSupplierOption(doc: Pick<SupplierDoc, '_id' | 'name'>): SupplierOptionDto {
  return supplierOptionDto.parse({ _id: doc._id.toString(), name: doc.name });
}

/** A supplier from the Archived list, with who archived it populated. */
export type ArchivedSupplierView = SupplierView & {
  archivedAt: Date;
  archivedBy: { _id: Types.ObjectId; name: string };
};

export function serializeArchivedSupplier(
  doc: ArchivedSupplierView,
  productCount: number,
): ArchivedSupplierDto {
  return archivedSupplierDto.parse({
    ...serializeSupplier(doc, productCount),
    archivedAt: doc.archivedAt.toISOString(),
    archivedBy: { _id: doc.archivedBy._id.toString(), name: doc.archivedBy.name },
  });
}
