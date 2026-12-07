import {
  archivedProductsListDto,
  nextSkuDto,
  type ArchivedProductsQuery,
  productsListDto,
  type ProductCreateInput,
  type ProductsQuery,
  type ProductUpdateInput,
  type Role,
} from '@inv/shared';
import type { Request, Response } from 'express';
import { serializeArchivedProduct, serializeProduct } from './product.serializer.js';
import * as productService from './product.service.js';

// requireAuth runs before every product route, so `req.user` is always set.
function roleOf(req: Request): Role {
  return req.user?.role ?? 'staff';
}

export async function list(req: Request, res: Response) {
  const role = roleOf(req);
  const result = await productService.listProducts(req.query as unknown as ProductsQuery);
  res.json(
    productsListDto.parse({
      ...result,
      items: result.items.map(({ doc, ...ctx }) => serializeProduct(doc, role, ctx)),
    }),
  );
}

export async function getOne(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.getProduct(req.params['id'] as string);
  res.json(serializeProduct(doc, roleOf(req), ctx));
}

export async function create(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.createProduct(
    { _id: req.user?._id ?? '', role: roleOf(req) },
    req.body as ProductCreateInput,
    req.file?.buffer,
  );
  res.status(201).json(serializeProduct(doc, roleOf(req), ctx));
}

export async function getNextSku(_req: Request, res: Response) {
  res.json(nextSkuDto.parse({ sku: await productService.nextSku() }));
}

export async function update(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.updateProduct(
    req.params['id'] as string,
    { _id: req.user?._id ?? '', role: roleOf(req) },
    req.body as ProductUpdateInput,
    req.file?.buffer,
  );
  res.json(serializeProduct(doc, roleOf(req), ctx));
}

export async function removeImage(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.removeProductImage(req.params['id'] as string);
  res.json(serializeProduct(doc, roleOf(req), ctx));
}

export async function listArchived(req: Request, res: Response) {
  const role = roleOf(req);
  const result = await productService.listArchivedProducts(req.query as unknown as ArchivedProductsQuery);
  res.json(
    archivedProductsListDto.parse({
      ...result,
      items: result.items.map(({ doc, ...ctx }) => serializeArchivedProduct(doc, role, ctx)),
    }),
  );
}

export async function archive(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.archiveProduct(req.params['id'] as string, {
    _id: req.user?._id ?? '',
    role: roleOf(req),
  });
  res.json(serializeProduct(doc, roleOf(req), ctx));
}

export async function restore(req: Request, res: Response) {
  const { doc, ...ctx } = await productService.restoreProduct(req.params['id'] as string);
  res.json(serializeProduct(doc, roleOf(req), ctx));
}
