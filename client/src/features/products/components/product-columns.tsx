import type { ProductDto } from '@inv/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { ArchiveIcon, ArrowLeftRightIcon, EllipsisIcon, HistoryIcon, PencilIcon } from 'lucide-react';
import { MoneyText } from '@/components/money-text';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { QuantityCell } from '@/features/movements/components/quantity-cell';
import { formatJalali } from '@/lib/format';
import { ProductThumbnail } from './product-thumbnail';

interface ColumnOptions {
  isAdmin: boolean;
  onEdit: (product: ProductDto) => void;
  onAdjust: (product: ProductDto) => void;
  onHistory: (product: ProductDto) => void;
  onArchive: (product: ProductDto) => void;
}

export function productColumns({
  isAdmin,
  onEdit,
  onAdjust,
  onHistory,
  onArchive,
}: ColumnOptions): ColumnDef<ProductDto, unknown>[] {
  return [
    {
      id: 'image',
      header: 'تصویر',
      cell: ({ row }) => <ProductThumbnail imageUrl={row.original.imageUrl} />,
    },
    {
      id: 'title',
      header: 'عنوان',
      cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
    },
    { id: 'sku', header: 'کد کالا', cell: ({ row }) => <span dir="ltr">{row.original.sku}</span> },
    { id: 'category', header: 'دسته‌بندی', cell: ({ row }) => row.original.category.title },
    {
      id: 'supplier',
      header: 'تأمین‌کننده',
      cell: ({ row }) => {
        const { supplier } = row.original;
        if (!supplier) return '—';
        return (
          <span className="inline-flex items-center gap-2">
            {supplier.name}
            {supplier.isArchived && <Badge variant="secondary">بایگانی‌شده</Badge>}
          </span>
        );
      },
    },
    {
      id: 'price',
      header: 'قیمت',
      enableSorting: true,
      cell: ({ row }) => <MoneyText value={row.original.price} />,
    },
    // Not rendered at all for Staff; the server leaves the field out as well.
    ...(isAdmin
      ? [
          {
            id: 'costPrice',
            header: 'قیمت خرید',
            cell: ({ row }) =>
              row.original.costPrice === undefined ? '—' : <MoneyText value={row.original.costPrice} />,
          } satisfies ColumnDef<ProductDto, unknown>,
        ]
      : []),
    {
      id: 'quantity',
      header: 'موجودی',
      enableSorting: true,
      cell: ({ row }) => <QuantityCell product={row.original} />,
    },
    { id: 'status', header: 'وضعیت', cell: ({ row }) => <StatusBadge status={row.original.stockStatus} /> },
    {
      id: 'createdAt',
      header: 'تاریخ ثبت',
      enableSorting: true,
      cell: ({ row }) => formatJalali(row.original.createdAt, { withTime: false }),
    },
    {
      id: 'actions',
      header: 'عملیات',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`عملیات ${row.original.title}`}>
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => onEdit(row.original)}>
              <PencilIcon /> ویرایش
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAdjust(row.original)}>
              <ArrowLeftRightIcon /> تنظیم موجودی
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onHistory(row.original)}>
              <HistoryIcon /> تاریخچه موجودی
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem variant="destructive" onSelect={() => onArchive(row.original)}>
                <ArchiveIcon /> بایگانی
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
}
