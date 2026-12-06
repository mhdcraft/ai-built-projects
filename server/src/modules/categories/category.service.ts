import type { CategoryCreateInput, CategoryUpdateInput } from '@inv/shared';
import { AppError } from '../../errors/app-error.js';
import { countActiveProductsBy } from '../../lib/product-counts.js';
import { Category, type CategoryDoc } from './category.model.js';

/** Persian title order, so the card grid reads alphabetically. */
const TITLE_COLLATION = { locale: 'fa' } as const;

export async function listCategories(): Promise<{ doc: CategoryDoc; productCount: number }[]> {
  const docs = await Category.find().collation(TITLE_COLLATION).sort({ title: 1, _id: 1 });
  const counts = await countActiveProductsBy(
    'category',
    docs.map((d) => d._id.toString()),
  );
  return docs.map((doc) => ({ doc, productCount: counts.get(doc._id.toString()) ?? 0 }));
}

async function withCount(doc: CategoryDoc) {
  const counts = await countActiveProductsBy('category', [doc._id.toString()]);
  return { doc, productCount: counts.get(doc._id.toString()) ?? 0 };
}

// A duplicate title surfaces as Mongo error 11000, which the error handler maps to DUPLICATE_TITLE.
export async function createCategory(input: CategoryCreateInput) {
  return withCount(await Category.create(input));
}

export async function updateCategory(id: string, input: CategoryUpdateInput) {
  const doc = await Category.findById(id);
  if (!doc) throw new AppError('NOT_FOUND');
  doc.set(input);
  await doc.save();
  return withCount(doc);
}
