import type { ArchivedProductDto, ArchivedSupplierDto } from '@inv/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { ArchiveRestoreIcon, HistoryIcon } from 'lucide-react';
import { MoneyText } from '@/components/money-text';
import { QuantityText } from '@/components/quantity-text';
import { SkuTag } from '@/components/sku-tag';
import { Button } from '@/components/ui/button';
import { ProductThumbnail } from '@/features/products/components/product-thumbnail';
import { formatJalali, toPersianDigits } from '@/lib/format';

function archiveColumns<T extends ArchivedProductDto | ArchivedSupplierDto>(): ColumnDef<T, unknown>[] {
  return [
    { id: 'archivedAt', header: 'تاریخ بایگانی', cell: ({ row }) => formatJalali(row.original.archivedAt) },
    { id: 'archivedBy', header: 'بایگانی‌کننده', cell: ({ row }) => row.original.archivedBy.name },
  ];
}

interface ProductColumnOptions {
  isAdmin: boolean;
  onHistory: (product: ArchivedProductDto) => void;
  onRestore: (product: ArchivedProductDto) => void;
}

export function archivedProductColumns({
  isAdmin,
  onHistory,
  onRestore,
}: ProductColumnOptions): ColumnDef<ArchivedProductDto, unknown>[] {
  return [
    {
      id: 'image',
      header: 'تصویر',
      meta: { card: 'media' },
      cell: ({ row }) => <ProductThumbnail imageUrl={row.original.imageUrl} />,
    },
    {
      id: 'title',
      header: 'عنوان',
      meta: { pinned: true },
      cell: ({ row }) => (
        <span className="font-bold" title={row.original.title}>
          {row.original.title}
        </span>
      ),
    },
    { id: 'sku', header: 'کد کالا', cell: ({ row }) => <SkuTag sku={row.original.sku} /> },
    { id: 'category', header: 'دسته‌بندی', cell: ({ row }) => row.original.category.title },
    { id: 'price', header: 'قیمت', cell: ({ row }) => <MoneyText value={row.original.price} /> },
    {
      id: 'quantity',
      header: 'موجودی',
      cell: ({ row }) => <QuantityText value={row.original.quantity} unit={row.original.unit} />,
    },
    ...archiveColumns<ArchivedProductDto>(),
    {
      id: 'actions',
      header: 'عملیات',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onHistory(row.original)}>
            <HistoryIcon /> تاریخچه
          </Button>
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => onRestore(row.original)}>
              <ArchiveRestoreIcon /> بازگردانی
            </Button>
          )}
        </div>
      ),
    },
  ];
}

interface SupplierColumnOptions {
  isAdmin: boolean;
  onRestore: (supplier: ArchivedSupplierDto) => void;
}

export function archivedSupplierColumns({
  isAdmin,
  onRestore,
}: SupplierColumnOptions): ColumnDef<ArchivedSupplierDto, unknown>[] {
  return [
    {
      id: 'name',
      header: 'نام',
      meta: { pinned: true },
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      id: 'phone',
      header: 'تلفن',
      cell: ({ row }) =>
        row.original.phone ? <span dir="ltr">{toPersianDigits(row.original.phone)}</span> : '—',
    },
    ...archiveColumns<ArchivedSupplierDto>(),
    // Staff have nothing to do here, so they get no actions column.
    ...(isAdmin
      ? [
          {
            id: 'actions',
            header: 'عملیات',
            cell: ({ row }) => (
              <Button variant="outline" size="sm" onClick={() => onRestore(row.original)}>
                <ArchiveRestoreIcon /> بازگردانی
              </Button>
            ),
          } satisfies ColumnDef<ArchivedSupplierDto, unknown>,
        ]
      : []),
  ];
}
