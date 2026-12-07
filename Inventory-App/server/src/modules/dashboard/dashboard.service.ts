import {
  BUSINESS_TIME_ZONE,
  type ChartMetric,
  type DashboardRange,
  type MovementType,
  type StockStatus,
} from '@inv/shared';
import type { PipelineStage, Types } from 'mongoose';
import { quantityFilterFor, restockQuantityFilter } from '../../lib/stock-status.js';
import { tehranRange } from '../../lib/tehran-day.js';
import { Category } from '../categories/category.model.js';
import { StockMovement } from '../movements/movement.model.js';
import { Product } from '../products/product.model.js';
import * as settingsService from '../settings/settings.service.js';

type TradeType = Extract<MovementType, 'receive' | 'ship'>;

// Current-stock figures count active products only; history figures never filter on archiving, so
// retiring a product leaves past totals alone.

// Money is rounded line by line, so a total equals the sum of the values shown in Stock Movements.
// Not `$round`, which rounds halves to even, unlike the `Math.round` those values use.
const wholeToman = (amount: object) => ({ $floor: { $add: [amount, 0.5] } });

const stockQuantity = { $toDouble: '$quantity' };
const movedQuantity = { $abs: { $toDouble: '$change' } };
// A receive is worth what it cost, a ship what it sold for.
const tradedPrice = { $cond: [{ $eq: ['$type', 'receive'] }, '$unitCost', '$unitPrice'] };

// One aggregation runs on one core, and converting every quantity is slow over a long period, so the
// period is read in slices side by side. Rows of different slices can share a group key: add them up.
const SLICES = 6;

async function aggregateTrades<Row>(from: Date, to: Date, group: PipelineStage.Group): Promise<Row[]> {
  const step = (to.getTime() - from.getTime()) / SLICES;
  const boundary = (i: number) => new Date(from.getTime() + Math.round(i * step));
  const rows = await Promise.all(
    Array.from({ length: SLICES }, (_, i) =>
      StockMovement.aggregate<Row>([
        {
          $match: {
            // `initial` and `adjustment` movements carry no money meaning and are not "received" or "shipped".
            type: { $in: ['receive', 'ship'] },
            occurredAt: { $gte: boundary(i), ...(i < SLICES - 1 ? { $lt: boundary(i + 1) } : { $lte: to }) },
          },
        },
        group,
      ]),
    ),
  );
  return rows.flat();
}

export async function getKpis() {
  const { lowStockThreshold } = await settingsService.get();
  const withStatus = (status: StockStatus) =>
    Product.countDocuments({ isArchived: false, quantity: quantityFilterFor(status, lowStockThreshold) });

  const [[totals], lowStock, outOfStock] = await Promise.all([
    Product.aggregate<{ totalProducts: number; stockValue: number; stockValueAtCost: number }>([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          stockValue: { $sum: wholeToman({ $multiply: ['$price', stockQuantity] }) },
          stockValueAtCost: { $sum: wholeToman({ $multiply: ['$costPrice', stockQuantity] }) },
        },
      },
    ]),
    withStatus('low_stock'),
    withStatus('out_of_stock'),
  ]);

  return {
    totalProducts: totals?.totalProducts ?? 0,
    stockValue: totals?.stockValue ?? 0,
    stockValueAtCost: totals?.stockValueAtCost ?? 0,
    lowStock,
    outOfStock,
  };
}

export async function getMovementSummary(days: DashboardRange) {
  const { previousStart, start, end } = tehranRange(days);
  const rows = await aggregateTrades<{
    _id: { type: TradeType; current: boolean };
    amount: number;
    margin: number;
  }>(previousStart, end, {
    $group: {
      _id: { type: '$type', current: { $gte: ['$occurredAt', start] } },
      amount: { $sum: wholeToman({ $multiply: [movedQuantity, tradedPrice] }) },
      margin: {
        $sum: wholeToman({ $multiply: [movedQuantity, { $subtract: ['$unitPrice', '$unitCost'] }] }),
      },
    },
  });

  const total = (type: TradeType, field: 'amount' | 'margin') => {
    const inPeriod = (current: boolean) =>
      rows
        .filter((row) => row._id.type === type && row._id.current === current)
        .reduce((sum, row) => sum + row[field], 0);
    return { current: inPeriod(true), previous: inPeriod(false) };
  };

  return {
    income: total('ship', 'amount'),
    receivedValue: total('receive', 'amount'),
    profit: total('ship', 'margin'),
  };
}

export async function getMovementsChart(days: DashboardRange, metric: ChartMetric) {
  const { start, end, dates } = tehranRange(days);
  const amount = metric === 'units' ? movedQuantity : wholeToman({ $multiply: [movedQuantity, tradedPrice] });

  const rows = await aggregateTrades<{ _id: { date: string; type: TradeType }; total: number }>(start, end, {
    $group: {
      _id: {
        date: { $dateToString: { date: '$occurredAt', format: '%Y-%m-%d', timezone: BUSINESS_TIME_ZONE } },
        type: '$type',
      },
      total: { $sum: amount },
    },
  });

  const totals = new Map<string, number>();
  for (const { _id, total } of rows) {
    const key = `${_id.date} ${_id.type}`;
    totals.set(key, (totals.get(key) ?? 0) + total);
  }
  // Summed kg quantities pick up float noise; quantities carry at most 2 decimals.
  const dayTotal = (date: string, type: TradeType) => Number((totals.get(`${date} ${type}`) ?? 0).toFixed(2));

  return dates.map((date) => ({
    date,
    received: dayTotal(date, 'receive'),
    shipped: dayTotal(date, 'ship'),
  }));
}

export async function getStockValueByCategory() {
  const rows = await Product.aggregate<{ _id: Types.ObjectId; value: number }>([
    { $match: { isArchived: false } },
    {
      $group: {
        _id: '$category',
        value: { $sum: wholeToman({ $multiply: ['$price', stockQuantity] }) },
      },
    },
    { $match: { value: { $gt: 0 } } },
  ]);
  const categories = await Category.find({ _id: { $in: rows.map((row) => row._id) } }, { title: 1 });
  const titles = new Map(categories.map((c) => [c._id.toString(), c.title]));

  return rows
    .map(({ _id, value }) => ({ category: { _id, title: titles.get(_id.toString()) ?? '—' }, value }))
    .sort((a, b) => b.value - a.value || a.category.title.localeCompare(b.category.title, 'fa'));
}

/** Low and out-of-stock products, the emptiest first. */
export async function listRestock(limit: number) {
  const { lowStockThreshold } = await settingsService.get();
  const docs = await Product.find({
    isArchived: false,
    quantity: restockQuantityFilter(lowStockThreshold),
  })
    .collation({ locale: 'fa' })
    .sort({ quantity: 1, title: 1, _id: 1 })
    .limit(limit)
    .populate<{ supplier: { _id: Types.ObjectId; name: string; isArchived: boolean } | null }>(
      'supplier',
      'name isArchived',
    );
  return { docs, threshold: lowStockThreshold };
}
