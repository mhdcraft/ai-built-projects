import {
  movementCreatorsDto,
  movementResultDto,
  movementsListDto,
  type MovementCreateInput,
  type MovementsQuery,
  type ProductMovementsQuery,
  type Role,
} from '@inv/shared';
import type { Request, Response } from 'express';
import { serializeProduct } from '../products/product.serializer.js';
import { getProduct } from '../products/product.service.js';
import { serializeMovement, type MovementView } from './movement.serializer.js';
import * as movementService from './movement.service.js';

// requireAuth runs before every movement route, so `req.user` is always set.
function roleOf(req: Request): Role {
  return req.user?.role ?? 'staff';
}

function listBody(req: Request, result: { items: MovementView[] }) {
  const role = roleOf(req);
  return movementsListDto.parse({
    ...result,
    items: result.items.map((doc) => serializeMovement(doc, role)),
  });
}

export async function create(req: Request, res: Response) {
  const productId = req.params['id'] as string;
  const role = roleOf(req);
  const created = await movementService.recordMovement(productId, req.body as MovementCreateInput, {
    _id: req.user?._id ?? '',
    role,
  });
  const [movement, { doc: product, ...ctx }] = await Promise.all([
    movementService.getMovement(created._id),
    getProduct(productId),
  ]);
  res.status(201).json(
    movementResultDto.parse({
      movement: serializeMovement(movement, role),
      product: serializeProduct(product, role, ctx),
    }),
  );
}

export async function listForProduct(req: Request, res: Response) {
  const result = await movementService.listProductMovements(
    req.params['id'] as string,
    req.query as unknown as ProductMovementsQuery,
  );
  res.json(listBody(req, result));
}

export async function list(req: Request, res: Response) {
  const result = await movementService.listMovements(req.query as unknown as MovementsQuery);
  res.json(listBody(req, result));
}

export async function creators(_req: Request, res: Response) {
  const users = await movementService.listCreators();
  res.json(movementCreatorsDto.parse(users.map((u) => ({ _id: u._id.toString(), name: u.name }))));
}
