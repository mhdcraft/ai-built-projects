import type { SupplierDto } from '@inv/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { ArchiveIcon, PencilIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatJalali, formatNumber, toPersianDigits } from '@/lib/format';

interface ColumnOptions {
  isAdmin: boolean;
  onEdit: (supplier: SupplierDto) => void;
  onArchive: (supplier: SupplierDto) => void;
}

const dash = (value: string) => value || '—';

export function supplierColumns({
  isAdmin,
  onEdit,
  onArchive,
}: ColumnOptions): ColumnDef<SupplierDto, unknown>[] {
  return [
    { id: 'name', header: 'نام', cell: ({ row }) => row.original.name },
    { id: 'contactPerson', header: 'مسئول', cell: ({ row }) => dash(row.original.contactPerson) },
    {
      id: 'phone',
      header: 'تلفن',
      cell: ({ row }) =>
        row.original.phone ? <span dir="ltr">{toPersianDigits(row.original.phone)}</span> : '—',
    },
    {
      id: 'email',
      header: 'ایمیل',
      cell: ({ row }) => (row.original.email ? <span dir="ltr">{row.original.email}</span> : '—'),
    },
    { id: 'productCount', header: 'تعداد کالا', cell: ({ row }) => formatNumber(row.original.productCount) },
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
        // Clicks here must not also open the supplier's products.
        <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => onEdit(row.original)}>
            <PencilIcon /> ویرایش
          </Button>
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => onArchive(row.original)}>
              <ArchiveIcon /> بایگانی
            </Button>
          )}
        </div>
      ),
    },
  ];
}
