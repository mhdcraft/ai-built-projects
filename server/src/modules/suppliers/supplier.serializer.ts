import { supplierDto, supplierOptionDto, type SupplierDto, type SupplierOptionDto } from '@inv/shared';
import type { SupplierDoc } from './supplier.model.js';

export function serializeSupplier(doc: SupplierDoc, productCount: number): SupplierDto {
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
