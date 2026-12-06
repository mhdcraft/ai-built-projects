import {
  normalizePersianText,
  toLatinDigits,
  type ProductCreateInput,
  type ProductsQuery,
  type Role,
} from '@inv/shared';
import type { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { findProductIdsWithMovements } from '../../lib/has-movements.js';
import { quantityFilterFor } from '../../lib/stock-status.js';
import { Category } from '../categories/category.model.js';
import * as settingsService from '../settings/settings.service.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { Product, type ProductDoc } from './product.model.js';
import type { ProductView, SerializeContext } from './product.serializer.js';

export interface Actor {
  _id: string;
  role: Role;
}

/** A product ready for `serializeProduct`: the view plus what the serializer cannot look up itself. */
export interface ProductResult extends SerializeContext {
  doc: ProductView;
}

interface PopulatedRefs {
  category: { _id: Types.ObjectId; title: string };
  supplier: { _id: Types.ObjectId; name: string; isArchived: boolean } | null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Titles are stored letter-normalised; SKUs and typed numbers use Latin digits, so the term is tried
// both as typed and digit-folded.
function searchFilter(search: string | undefined): FilterQuery<ProductDoc> {
  if (!search) return {};
  const typed = normalizePersianText(search);
  const folded = toLatinDigits(typed);
  const terms = typed === folded ? [typed] : [typed, folded];
  const pattern = new RegExp(terms.map(escapeRegex).join('|'), 'i');
  return { $or: [{ title: pattern }, { sku: pattern }] };
}

async function toResults(docs: ProductView[]): Promise<ProductResult[]> {
  const [settings, withMovements] = await Promise.all([
    settingsService.get(),
    findProductIdsWithMovements(docs.map((d) => d._id.toString())),
  ]);
  return docs.map((doc) => ({
    doc,
    threshold: settings.lowStockThreshold,
    hasMovements: withMovements.has(doc._id.toString()),
  }));
}

export async function listProducts({
  search,
  category,
  supplier,
  stockStatus,
  sort,
  page,
  limit,
}: ProductsQuery) {
  // Read on every request so a Settings change applies at once (settings caches it in memory).
  const { lowStockThreshold } = await settingsService.get();
  const filter: FilterQuery<ProductDoc> = { isArchived: false, ...searchFilter(search) };
  if (category) filter.category = category;
  if (supplier) filter.supplier = supplier;
  if (stockStatus) filter.quantity = quantityFilterFor(stockStatus, lowStockThreshold);

  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  const [docs, total] = await Promise.all([
    Product.find(filter)
      .collation({ locale: 'fa' })
      // _id breaks ties so equal quantities or dates never shuffle between pages.
      .sort({ [field]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate<Pick<PopulatedRefs, 'category'>>('category', 'title')
      .populate<Pick<PopulatedRefs, 'supplier'>>('supplier', 'name isArchived'),
    Product.countDocuments(filter),
  ]);
  return { items: await toResults(docs), page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function loadView(id: string): Promise<ProductView> {
  const doc = await Product.findById(id)
    .populate<Pick<PopulatedRefs, 'category'>>('category', 'title')
    .populate<Pick<PopulatedRefs, 'supplier'>>('supplier', 'name isArchived');
  if (!doc) throw new AppError('NOT_FOUND');
  return doc;
}

/** Returns archived products too: the DTO carries `isArchived` and the Archived page (05) reuses it. */
export async function getProduct(id: string): Promise<ProductResult> {
  const [result] = await toResults([await loadView(id)]);
  if (!result) throw new AppError('INTERNAL_ERROR');
  return result;
}

async function assertCategoryExists(id: string) {
  if (!(await Category.exists({ _id: id }))) {
    throw new AppError('VALIDATION_ERROR', { fields: { category: 'دسته‌بندی یافت نشد' } });
  }
}

// Only a supplier that is being set can be refused: leaving an archived one in place is fine.
async function assertSupplierActive(id: string) {
  const supplier = await Supplier.findById(id, { isArchived: 1 });
  if (!supplier) throw new AppError('VALIDATION_ERROR', { fields: { supplier: 'تأمین‌کننده یافت نشد' } });
  if (supplier.isArchived) {
    throw new AppError('SUPPLIER_ARCHIVED', { fields: { supplier: 'این تأمین‌کننده بایگانی شده است' } });
  }
}

/**
 * Quantity is never set here: a new product starts at 0 and `initialQuantity` is ignored until
 * sub-PRD 04 turns it into an `initial` movement. Staff cannot set a cost price.
 */
export async function createProduct(actor: Actor, input: ProductCreateInput): Promise<ProductResult> {
  await assertCategoryExists(input.category);
  if (input.supplier) await assertSupplierActive(input.supplier);

  const doc = await Product.create({
    title: input.title,
    sku: input.sku,
    description: input.description ?? '',
    category: input.category,
    ...(input.supplier && { supplier: input.supplier }),
    unit: input.unit,
    price: input.price,
    costPrice: actor.role === 'admin' ? (input.costPrice ?? 0) : 0,
    createdBy: actor._id,
  });
  return getProduct(doc._id.toString());
}
