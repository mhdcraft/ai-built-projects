import { UNIT_LABELS_FA, type MovementDto } from '@inv/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { MoneyText } from '@/components/money-text';
import { Badge } from '@/components/ui/badge';
import { MovementDate } from './movement-date';
import { MovementTypeBadge } from './movement-type-badge';
import { SignedQuantity, Transition } from './stock-change';

type Column = ColumnDef<MovementDto, unknown>;

const date: Column = {
  id: 'date',
  header: 'تاریخ',
  cell: ({ row }) => <MovementDate movement={row.original} />,
};

const product: Column = {
  id: 'product',
  header: 'کالا',
  meta: { pinned: true },
  cell: ({ row }) => (
    <span className="inline-flex items-center gap-2 font-medium">
      {row.original.product.title}
      {row.original.product.isArchived && <Badge variant="secondary">بایگانی‌شده</Badge>}
    </span>
  ),
};

const category: Column = {
  id: 'category',
  header: 'دسته‌بندی',
  cell: ({ row }) => row.original.category.title,
};

const type: Column = {
  id: 'type',
  header: 'نوع',
  meta: { card: 'badge' },
  cell: ({ row }) => <MovementTypeBadge type={row.original.type} />,
};

const change: Column = {
  id: 'change',
  header: 'تغییر',
  cell: ({ row }) => (
    <span className="font-bold whitespace-nowrap">
      <SignedQuantity value={row.original.change} unit={row.original.product.unit} />{' '}
      {UNIT_LABELS_FA[row.original.product.unit]}
    </span>
  ),
};

const beforeAfter: Column = {
  id: 'beforeAfter',
  header: 'موجودی قبل و بعد',
  cell: ({ row }) => (
    <Transition
      from={row.original.quantityBefore}
      to={row.original.quantityAfter}
      unit={row.original.product.unit}
    />
  ),
};

const party: Column = {
  id: 'party',
  header: 'تأمین‌کننده / مشتری',
  cell: ({ row }) => row.original.supplier?.name || row.original.customer || '—',
};

const unitCost: Column = {
  id: 'unitCost',
  header: 'قیمت خرید واحد',
  cell: ({ row }) =>
    row.original.type === 'receive' && row.original.unitCost !== undefined ? (
      <MoneyText value={row.original.unitCost} />
    ) : (
      '—'
    ),
};

const value: Column = {
  id: 'value',
  header: 'ارزش',
  cell: ({ row }) => <MoneyText value={row.original.value} />,
};

const description: Column = {
  id: 'description',
  header: 'توضیحات',
  meta: { card: 'wide' },
  cell: ({ row }) => (
    <span className="block max-w-56 truncate" title={row.original.description}>
      {row.original.description || '—'}
    </span>
  ),
};

const createdBy: Column = {
  id: 'createdBy',
  header: 'ثبت‌کننده',
  cell: ({ row }) => row.original.createdBy.name,
};

// Unit cost is Admin-only: the column does not exist for Staff, and the server leaves the field out.
const adminOnly = (isAdmin: boolean) => (isAdmin ? [unitCost] : []);

/** One product's history: the product itself is in the title. */
export function historyColumns(isAdmin: boolean): Column[] {
  return [date, type, change, beforeAfter, party, ...adminOnly(isAdmin), description, createdBy];
}

/** The global log. */
export function movementColumns(isAdmin: boolean): Column[] {
  return [
    date,
    product,
    category,
    type,
    change,
    beforeAfter,
    party,
    value,
    ...adminOnly(isAdmin),
    description,
    createdBy,
  ];
}
