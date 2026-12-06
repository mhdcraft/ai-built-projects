import { categoryDto, type CategoryDto } from '@inv/shared';
import type { CategoryDoc } from './category.model.js';

export function serializeCategory(doc: CategoryDoc, productCount: number): CategoryDto {
  return categoryDto.parse({
    _id: doc._id.toString(),
    title: doc.title,
    description: doc.description ?? '',
    productCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
}
