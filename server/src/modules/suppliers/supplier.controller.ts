import {
  archivedSuppliersListDto,
  supplierOptionsDto,
  suppliersListDto,
  type ArchivedSuppliersQuery,
  type SupplierCreateInput,
  type SuppliersQuery,
  type SupplierUpdateInput,
} from '@inv/shared';
import type { Request, Response } from 'express';
import {
  serializeArchivedSupplier,
  serializeSupplier,
  serializeSupplierOption,
} from './supplier.serializer.js';
import * as supplierService from './supplier.service.js';

export async function list(req: Request, res: Response) {
  const result = await supplierService.listSuppliers(req.query as unknown as SuppliersQuery);
  res.json(
    suppliersListDto.parse({
      ...result,
      items: result.items.map(({ doc, productCount }) => serializeSupplier(doc, productCount)),
    }),
  );
}

export async function options(_req: Request, res: Response) {
  const docs = await supplierService.listSupplierOptions();
  res.json(supplierOptionsDto.parse(docs.map(serializeSupplierOption)));
}

export async function create(req: Request, res: Response) {
  const { doc, productCount } = await supplierService.createSupplier(
    req.user?._id ?? '',
    req.body as SupplierCreateInput,
  );
  res.status(201).json(serializeSupplier(doc, productCount));
}

export async function update(req: Request, res: Response) {
  const { doc, productCount } = await supplierService.updateSupplier(
    req.params['id'] as string,
    req.body as SupplierUpdateInput,
  );
  res.json(serializeSupplier(doc, productCount));
}

export async function listArchived(req: Request, res: Response) {
  const result = await supplierService.listArchivedSuppliers(req.query as unknown as ArchivedSuppliersQuery);
  res.json(
    archivedSuppliersListDto.parse({
      ...result,
      items: result.items.map(({ doc, productCount }) => serializeArchivedSupplier(doc, productCount)),
    }),
  );
}

export async function archive(req: Request, res: Response) {
  const { doc, productCount } = await supplierService.archiveSupplier(
    req.params['id'] as string,
    req.user?._id ?? '',
  );
  res.json(serializeSupplier(doc, productCount));
}

export async function restore(req: Request, res: Response) {
  const { doc, productCount } = await supplierService.restoreSupplier(req.params['id'] as string);
  res.json(serializeSupplier(doc, productCount));
}
