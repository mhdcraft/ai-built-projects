import type { CategoryCreateInput, CategoryUpdateInput } from '@inv/shared';
import type { Request, Response } from 'express';
import * as categoryService from './category.service.js';
import { serializeCategory } from './category.serializer.js';

export async function list(_req: Request, res: Response) {
  const items = await categoryService.listCategories();
  res.json(items.map(({ doc, productCount }) => serializeCategory(doc, productCount)));
}

export async function create(req: Request, res: Response) {
  const { doc, productCount } = await categoryService.createCategory(req.body as CategoryCreateInput);
  res.status(201).json(serializeCategory(doc, productCount));
}

export async function update(req: Request, res: Response) {
  const { doc, productCount } = await categoryService.updateCategory(
    req.params['id'] as string,
    req.body as CategoryUpdateInput,
  );
  res.json(serializeCategory(doc, productCount));
}
