import {
  normalizePersianText,
  toLatinDigits,
  type SupplierCreateInput,
  type SuppliersQuery,
  type SupplierUpdateInput,
} from '@inv/shared';
import type { FilterQuery } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { countActiveProductsBy } from '../../lib/product-counts.js';
import { Supplier, type SupplierDoc } from './supplier.model.js';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Stored names are Persian-normalised and phones use Latin digits, so the term is folded the same way.
function searchFilter(search: string | undefined): FilterQuery<SupplierDoc> {
  if (!search) return {};
  const pattern = new RegExp(escapeRegex(toLatinDigits(normalizePersianText(search))), 'i');
  return { $or: [{ name: pattern }, { phone: pattern }, { email: pattern }] };
}

async function withCounts(docs: SupplierDoc[]) {
  const counts = await countActiveProductsBy(
    'supplier',
    docs.map((d) => d._id.toString()),
  );
  return docs.map((doc) => ({ doc, productCount: counts.get(doc._id.toString()) ?? 0 }));
}

export async function listSuppliers({ search, sort, page, limit }: SuppliersQuery) {
  const filter: FilterQuery<SupplierDoc> = { isArchived: false, ...searchFilter(search) };
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  const [docs, total] = await Promise.all([
    Supplier.find(filter)
      .collation({ locale: 'fa' })
      // _id breaks ties so equal names or dates never shuffle between pages.
      .sort({ [field]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Supplier.countDocuments(filter),
  ]);
  return { items: await withCounts(docs), page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function listSupplierOptions() {
  return Supplier.find({ isArchived: false }, { name: 1 })
    .collation({ locale: 'fa' })
    .sort({ name: 1, _id: 1 });
}

// A duplicate name surfaces as Mongo error 11000, which the error handler maps to DUPLICATE_NAME.
export async function createSupplier(actorId: string, input: SupplierCreateInput) {
  const [item] = await withCounts([await Supplier.create({ ...input, createdBy: actorId })]);
  if (!item) throw new AppError('INTERNAL_ERROR');
  return item;
}

export async function updateSupplier(id: string, input: SupplierUpdateInput) {
  const doc = await Supplier.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  if (doc.isArchived) throw new AppError('SUPPLIER_ARCHIVED');
  doc.set(input);
  await doc.save();
  const [item] = await withCounts([doc]);
  if (!item) throw new AppError('INTERNAL_ERROR');
  return item;
}
