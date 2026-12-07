import {
  movementChange,
  movementCreateSchemaFor,
  type MovementCreateInput,
  type MovementsQuery,
  type MovementType,
  type ProductMovementsQuery,
  type Role,
} from '@inv/shared';
import type { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { decimalToNumber, numberToDecimal } from '../../lib/decimal.js';
import { logger } from '../../lib/logger.js';
import { Product } from '../products/product.model.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { User } from '../users/user.model.js';
import { checkAndNotify } from './alert.service.js';
import { StockMovement, type MovementDoc } from './movement.model.js';
import type { MovementView } from './movement.serializer.js';

export interface MovementActor {
  _id: string;
  role: Role;
}

export interface MovementMeta {
  /** Defaults to now. */
  occurredAt?: Date;
  /** Seeds only: when the movement counts as recorded. Never taken from a request. */
  recordedAt?: Date;
  supplier?: string;
  /** Receive by an Admin only; everything else records the current cost price. */
  unitCost?: number;
  customer?: string;
  description?: string;
}

/**
 * The only code that writes `Product.quantity`. There are no transactions, so the product is updated
 * first with one conditional atomic update, then the movement is inserted; a failed insert is undone
 * with the opposite `$inc`. `change` is signed and already checked against the unit's precision.
 */
export async function applyMovement(
  productId: string,
  type: MovementType,
  change: number,
  meta: MovementMeta,
  actor: MovementActor,
): Promise<MovementDoc> {
  // An Admin's receive carries the new cost price; the product takes it in the same update.
  const newCost = type === 'receive' && actor.role === 'admin' ? meta.unitCost : undefined;
  // The old document gives `quantityBefore`, the price and the cost as they were at this instant.
  const product = await Product.findOneAndUpdate(
    {
      _id: productId,
      isArchived: false,
      // Part of the same operation, so two ships at once cannot take stock below 0.
      ...(change < 0 && { quantity: { $gte: numberToDecimal(-change) } }),
    },
    {
      $inc: { quantity: numberToDecimal(change) },
      ...(newCost !== undefined && { $set: { costPrice: newCost } }),
    },
    { new: false },
  );
  if (!product) throw await refusal(productId);

  const before = decimalToNumber(product.quantity);
  const after = Number((before + change).toFixed(2));
  const now = new Date();
  let movement: MovementDoc;
  try {
    movement = await StockMovement.create({
      product: product._id,
      type,
      change: numberToDecimal(change),
      quantityBefore: numberToDecimal(before),
      quantityAfter: numberToDecimal(after),
      unitPrice: product.price,
      unitCost: newCost ?? product.costPrice,
      supplier: meta.supplier,
      customer: meta.customer ?? '',
      description: meta.description ?? '',
      occurredAt: meta.occurredAt ?? now,
      createdAt: meta.recordedAt ?? now,
      createdBy: actor._id,
    });
  } catch (error) {
    await undo(product._id, change, newCost, product.costPrice);
    throw error;
  }

  void checkAndNotify(before, after, product, actor);
  return movement;
}

// Why the conditional update matched nothing.
async function refusal(productId: string): Promise<AppError> {
  const product = await Product.findById(productId, { isArchived: 1 });
  if (!product) return new AppError('NOT_FOUND');
  return new AppError(product.isArchived ? 'PRODUCT_ARCHIVED' : 'INSUFFICIENT_STOCK');
}

// Keeps «quantity = sum of movements» when the movement could not be inserted.
async function undo(
  productId: Types.ObjectId,
  change: number,
  newCost: number | undefined,
  oldCost: number,
): Promise<void> {
  try {
    await Product.updateOne({ _id: productId }, { $inc: { quantity: numberToDecimal(-change) } });
    // Only while it is still the value just set: a later change by someone else is theirs to keep.
    if (newCost !== undefined) {
      await Product.updateOne({ _id: productId, costPrice: newCost }, { $set: { costPrice: oldCost } });
    }
  } catch (err) {
    logger.error(
      { err, productId: productId.toString(), change },
      'Could not undo a quantity change; the product no longer matches its movements',
    );
  }
}

// A receive always names an active supplier: the one sent, or else the product's default.
async function receiveSupplier(sent: string | undefined, fallback: string | undefined): Promise<string> {
  const id = sent ?? fallback;
  const supplier = id ? await Supplier.findById(id, { isArchived: 1 }) : null;
  if (sent && supplier?.isArchived) {
    throw new AppError('SUPPLIER_ARCHIVED', { fields: { supplier: 'این تأمین‌کننده بایگانی شده است' } });
  }
  if (!supplier || supplier.isArchived) {
    throw new AppError('VALIDATION_ERROR', { fields: { supplier: 'تأمین‌کننده را انتخاب کنید' } });
  }
  return supplier._id.toString();
}

/** POST /products/:id/movements: the rules that need the product, then `applyMovement`. */
export async function recordMovement(
  productId: string,
  input: MovementCreateInput,
  actor: MovementActor,
): Promise<MovementDoc> {
  const product = await Product.findById(productId, { unit: 1, supplier: 1, isArchived: 1 });
  if (!product) throw new AppError('NOT_FOUND');
  if (product.isArchived) throw new AppError('PRODUCT_ARCHIVED');
  // The request was validated without knowing the unit; this adds its precision rule.
  movementCreateSchemaFor(product.unit).parse(input);

  const meta: MovementMeta = { description: input.description };
  if (input.type !== 'adjustment' && input.occurredAt) meta.occurredAt = new Date(input.occurredAt);
  if (input.type === 'ship') meta.customer = input.customer;
  if (input.type === 'receive') {
    meta.supplier = await receiveSupplier(input.supplier, product.supplier?.toString());
    meta.unitCost = input.unitCost;
  }
  return applyMovement(productId, input.type, movementChange(input), meta, actor);
}

const VIEW_PATHS = [
  {
    path: 'product',
    select: 'title sku unit isArchived category',
    populate: { path: 'category', select: 'title' },
  },
  { path: 'supplier', select: 'name' },
  { path: 'createdBy', select: 'name' },
];

export async function getMovement(id: Types.ObjectId): Promise<MovementView> {
  const doc = await StockMovement.findById(id).populate(VIEW_PATHS);
  if (!doc) throw new AppError('NOT_FOUND');
  // `populate` with a path list is not reflected in the document type.
  return doc as unknown as MovementView;
}

async function page(filter: FilterQuery<MovementDoc>, { page, limit }: ProductMovementsQuery) {
  const [docs, total] = await Promise.all([
    StockMovement.find(filter)
      // _id breaks ties so movements with the same time never shuffle between pages.
      .sort({ occurredAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(VIEW_PATHS),
    StockMovement.countDocuments(filter),
  ]);
  // `populate` with a path list is not reflected in the document type.
  const items = docs as unknown as MovementView[];
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

/** One product's history. Archived products keep theirs, so they are not refused. */
export async function listProductMovements(productId: string, query: ProductMovementsQuery) {
  if (!(await Product.exists({ _id: productId }))) throw new AppError('NOT_FOUND');
  return page({ product: productId }, query);
}

/** The global log. Movements of archived products stay in it. */
export async function listMovements(query: MovementsQuery) {
  const { type, product, category, supplier, createdBy, from, to } = query;
  const filter: FilterQuery<MovementDoc> = {};
  if (type) filter.type = { $in: type };
  if (supplier) filter.supplier = supplier;
  if (createdBy) filter.createdBy = createdBy;
  if (from || to) {
    filter.occurredAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
  }
  // A movement has no category of its own: it follows the product's current one.
  if (category) {
    const ids = await Product.distinct('_id', { category });
    filter.product = { $in: ids, ...(product && { $eq: product }) };
  } else if (product) {
    filter.product = product;
  }
  return page(filter, query);
}

export async function listCreators() {
  const ids = await StockMovement.distinct('createdBy');
  return User.find({ _id: { $in: ids } }, { name: 1 })
    .collation({ locale: 'fa' })
    .sort({ name: 1, _id: 1 });
}
