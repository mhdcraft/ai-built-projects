import {
  normalizePersianText,
  toLatinDigits,
  type ArchivedProductsQuery,
  type ProductCreateInput,
  type ProductsQuery,
  type ProductUpdateInput,
  type Role,
} from '@inv/shared';
import { Types, type FilterQuery } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { rethrowWithArchivedHint, UNIQUE_COLLATION } from '../../lib/archived-duplicate.js';
import { findProductIdsWithMovements } from '../../lib/has-movements.js';
import { logger } from '../../lib/logger.js';
import { quantityFilterFor } from '../../lib/stock-status.js';
import { Category } from '../categories/category.model.js';
import { applyMovement } from '../movements/movement.service.js';
import * as settingsService from '../settings/settings.service.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { processImage, removeImage, saveImage } from './image.service.js';
import { Product, type ProductDoc } from './product.model.js';
import type { ArchivedProductView, ProductView, SerializeContext } from './product.serializer.js';

export interface Actor {
  _id: string;
  role: Role;
}

/** A product ready for `serializeProduct`: the view plus what the serializer cannot look up itself. */
export interface ProductResult<Doc extends ProductView = ProductView> extends SerializeContext {
  doc: Doc;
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

async function toResults<Doc extends ProductView>(docs: Doc[]): Promise<ProductResult<Doc>[]> {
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
  order,
  page,
  limit,
}: ProductsQuery) {
  // Read on every request so a Settings change applies at once (settings caches it in memory).
  const { lowStockThreshold } = await settingsService.get();
  const filter: FilterQuery<ProductDoc> = { isArchived: false, ...searchFilter(search) };
  if (category) filter.category = category;
  if (supplier) filter.supplier = supplier;
  if (stockStatus) filter.quantity = quantityFilterFor(stockStatus, lowStockThreshold);

  const direction = order === 'asc' ? 1 : -1;
  const [docs, total] = await Promise.all([
    Product.find(filter)
      .collation({ locale: 'fa' })
      // _id breaks ties so equal quantities or dates never shuffle between pages.
      .sort({ [sort]: direction, _id: direction })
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

export async function listArchivedProducts({ search, page, limit }: ArchivedProductsQuery) {
  const filter: FilterQuery<ProductDoc> = { isArchived: true, ...searchFilter(search) };
  const [docs, total] = await Promise.all([
    Product.find(filter)
      .sort({ archivedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate<Pick<PopulatedRefs, 'category'>>('category', 'title')
      .populate<Pick<PopulatedRefs, 'supplier'>>('supplier', 'name isArchived')
      .populate<Pick<ArchivedProductView, 'archivedBy'>>('archivedBy', 'name'),
    Product.countDocuments(filter),
  ]);
  // The archive flow always sets `archivedAt`, which the schema type cannot say.
  const items = await toResults(docs as unknown as ArchivedProductView[]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

/**
 * Archiving an archived product changes nothing, so the first date and Admin are kept.
 * `archivedAt` is for the seed; a request never sends it.
 */
export async function archiveProduct(
  id: string,
  actor: Actor,
  archivedAt: Date = new Date(),
): Promise<ProductResult> {
  await Product.updateOne(
    { _id: id, isArchived: false },
    { $set: { isArchived: true, archivedAt, archivedBy: actor._id } },
  );
  return getProduct(id);
}

export async function restoreProduct(id: string): Promise<ProductResult> {
  await Product.updateOne(
    { _id: id, isArchived: true },
    { $set: { isArchived: false }, $unset: { archivedAt: 1, archivedBy: 1 } },
  );
  return getProduct(id);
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

const SKU_PREFIX = 'PRD-';

const rethrowProductClash = (error: unknown, values: { title?: string; sku?: string }) =>
  rethrowWithArchivedHint(error, values, (filter) =>
    Product.exists({ ...filter, isArchived: true }).collation(UNIQUE_COLLATION),
  );

/** The next free `PRD-NNNNNN`: highest numeric suffix + 1, counting archived products too. */
export async function nextSku(): Promise<string> {
  const [top] = await Product.aggregate<{ n: number }>([
    { $match: { sku: /^PRD-\d{1,9}$/ } },
    { $project: { n: { $toInt: { $substrCP: ['$sku', SKU_PREFIX.length, 9] } } } },
    { $sort: { n: -1 } },
    { $limit: 1 },
  ]);
  return `${SKU_PREFIX}${String((top?.n ?? 0) + 1).padStart(6, '0')}`;
}

/**
 * Quantity is never set here: a new product starts at 0 and `initialQuantity` becomes an `initial`
 * movement. Staff cannot set a cost price.
 */
export async function createProduct(
  actor: Actor,
  input: ProductCreateInput,
  image?: Buffer,
): Promise<ProductResult> {
  // Decode the image before anything is written, so a bad file leaves nothing behind.
  const processed = image ? await processImage(image) : undefined;
  await assertCategoryExists(input.category);
  if (input.supplier) await assertSupplierActive(input.supplier);

  // The file is named by the product id, so the id is generated up front.
  const _id = new Types.ObjectId();
  const imageUrl = processed ? await saveImage(_id.toString(), processed) : undefined;
  try {
    await insertProduct(_id, actor, input, imageUrl);
  } catch (error) {
    // Nothing references the file yet (a duplicate title or SKU, for example): do not leave it behind.
    if (imageUrl) await removeImage(_id.toString());
    await rethrowProductClash(error, input);
  }
  if (input.initialQuantity > 0) await recordInitialStock(_id.toString(), input.initialQuantity, actor);
  return getProduct(_id.toString());
}

// The product exists by now and is never hard-deleted, so failing the request would only make a retry
// hit a duplicate. It is returned with quantity 0, which the client notices and reports.
async function recordInitialStock(productId: string, quantity: number, actor: Actor): Promise<void> {
  try {
    await applyMovement(productId, 'initial', quantity, {}, actor);
  } catch (err) {
    logger.error({ err, productId, quantity }, 'Initial stock was not recorded');
  }
}

async function insertProduct(
  _id: Types.ObjectId,
  actor: Actor,
  input: ProductCreateInput,
  imageUrl: string | undefined,
): Promise<void> {
  await Product.create({
    _id,
    ...(imageUrl && { imageUrl }),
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
}

/**
 * Edits a product. Quantity cannot arrive here (the shared schema is strict). Staff's `costPrice`
 * is dropped, the unit is locked once movements exist, and an archived supplier is refused only
 * when it is being newly set.
 */
export async function updateProduct(
  id: string,
  actor: Actor,
  input: ProductUpdateInput,
  image?: Buffer,
): Promise<ProductResult> {
  const processed = image ? await processImage(image) : undefined;
  const doc = await Product.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  if (doc.isArchived) throw new AppError('PRODUCT_ARCHIVED');

  if (input.unit !== undefined && input.unit !== doc.unit) {
    const locked = await findProductIdsWithMovements([id]);
    if (locked.has(id)) throw new AppError('UNIT_LOCKED');
  }
  if (input.category !== undefined && input.category !== doc.category.toString()) {
    await assertCategoryExists(input.category);
  }
  if (input.supplier && input.supplier !== doc.supplier?.toString()) {
    await assertSupplierActive(input.supplier);
  }

  if (input.title !== undefined) doc.title = input.title;
  if (input.sku !== undefined) doc.sku = input.sku;
  if (input.description !== undefined) doc.description = input.description;
  if (input.category !== undefined) doc.category = new Types.ObjectId(input.category);
  if (input.supplier === null) doc.supplier = undefined;
  else if (input.supplier !== undefined) doc.supplier = new Types.ObjectId(input.supplier);
  if (input.unit !== undefined) doc.unit = input.unit;
  if (input.price !== undefined) doc.price = input.price;
  if (input.costPrice !== undefined && actor.role === 'admin') doc.costPrice = input.costPrice;

  // A duplicate title or SKU surfaces as Mongo error 11000, which the error handler maps to a 409.
  await doc.save().catch((error: unknown) => rethrowProductClash(error, input));
  // After the save, so a refused edit never replaces the image.
  if (processed) await attachImage(doc, processed);
  return getProduct(id);
}

// Overwrites `uploads/products/<id>.webp` (the old file is replaced) and stores the new versioned URL.
async function attachImage(doc: ProductDoc, processed: Buffer): Promise<void> {
  doc.imageUrl = await saveImage(doc._id.toString(), processed);
  await doc.save();
}

/** Seeds: puts an image on an existing product through the same path as an edit. */
export async function setProductImage(id: string, image: Buffer): Promise<void> {
  const processed = await processImage(image);
  const doc = await Product.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  await attachImage(doc, processed);
}

export async function removeProductImage(id: string): Promise<ProductResult> {
  const doc = await Product.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  if (doc.isArchived) throw new AppError('PRODUCT_ARCHIVED');
  doc.imageUrl = undefined;
  await doc.save();
  await removeImage(id);
  return getProduct(id);
}
