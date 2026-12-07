import {
  normalizePersianText,
  toLatinDigits,
  type ArchivedSuppliersQuery,
  type SupplierCreateInput,
  type SuppliersQuery,
  type SupplierUpdateInput,
} from '@inv/shared';
import type { FilterQuery } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { rethrowWithArchivedHint, UNIQUE_COLLATION } from '../../lib/archived-duplicate.js';
import { countActiveProductsBy } from '../../lib/product-counts.js';
import { Supplier, type SupplierDoc } from './supplier.model.js';
import type { ArchivedSupplierView } from './supplier.serializer.js';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Stored names are Persian-normalised and phones use Latin digits, so the term is folded the same way.
function searchFilter(search: string | undefined): FilterQuery<SupplierDoc> {
  if (!search) return {};
  const pattern = new RegExp(escapeRegex(toLatinDigits(normalizePersianText(search))), 'i');
  return { $or: [{ name: pattern }, { phone: pattern }, { email: pattern }] };
}

async function withCounts<Doc extends Pick<SupplierDoc, '_id'>>(docs: Doc[]) {
  const counts = await countActiveProductsBy(
    'supplier',
    docs.map((d) => d._id.toString()),
  );
  return docs.map((doc) => ({ doc, productCount: counts.get(doc._id.toString()) ?? 0 }));
}

export async function listSuppliers({ search, sort, order, page, limit }: SuppliersQuery) {
  const filter: FilterQuery<SupplierDoc> = { isArchived: false, ...searchFilter(search) };
  const direction = order === 'asc' ? 1 : -1;
  const [docs, total] = await Promise.all([
    Supplier.find(filter)
      .collation({ locale: 'fa' })
      // _id breaks ties so equal names or dates never shuffle between pages.
      .sort({ [sort]: direction, _id: direction })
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

async function withCount(doc: SupplierDoc) {
  const [item] = await withCounts([doc]);
  if (!item) throw new AppError('INTERNAL_ERROR');
  return item;
}

const rethrowSupplierClash = (error: unknown, values: { name?: string }) =>
  rethrowWithArchivedHint(error, values, (filter) =>
    Supplier.exists({ ...filter, isArchived: true }).collation(UNIQUE_COLLATION),
  );

// A duplicate name surfaces as Mongo error 11000, which the error handler maps to DUPLICATE_NAME.
export async function createSupplier(actorId: string, input: SupplierCreateInput) {
  const doc = await Supplier.create({ ...input, createdBy: actorId }).catch((error: unknown) =>
    rethrowSupplierClash(error, input),
  );
  return withCount(doc);
}

export async function updateSupplier(id: string, input: SupplierUpdateInput) {
  const doc = await Supplier.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  if (doc.isArchived) throw new AppError('SUPPLIER_ARCHIVED');
  doc.set(input);
  await doc.save().catch((error: unknown) => rethrowSupplierClash(error, input));
  return withCount(doc);
}

export async function listArchivedSuppliers({ page, limit }: ArchivedSuppliersQuery) {
  const filter: FilterQuery<SupplierDoc> = { isArchived: true };
  const [docs, total] = await Promise.all([
    Supplier.find(filter)
      .sort({ archivedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate<Pick<ArchivedSupplierView, 'archivedBy'>>('archivedBy', 'name'),
    Supplier.countDocuments(filter),
  ]);
  // The archive flow always sets `archivedAt`, which the schema type cannot say.
  const items = await withCounts(docs as unknown as ArchivedSupplierView[]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function getSupplier(id: string) {
  const doc = await Supplier.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  return withCount(doc);
}

/** Archiving an archived supplier changes nothing, so the first date and Admin are kept. */
export async function archiveSupplier(id: string, actorId: string) {
  await Supplier.updateOne(
    { _id: id, isArchived: false },
    { $set: { isArchived: true, archivedAt: new Date(), archivedBy: actorId } },
  );
  return getSupplier(id);
}

export async function restoreSupplier(id: string) {
  await Supplier.updateOne(
    { _id: id, isArchived: true },
    { $set: { isArchived: false }, $unset: { archivedAt: 1, archivedBy: 1 } },
  );
  return getSupplier(id);
}
