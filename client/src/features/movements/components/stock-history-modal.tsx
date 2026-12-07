import { DEFAULT_PAGE_SIZE, type ProductDto } from '@inv/shared';
import { HistoryIcon, TriangleAlertIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useProductMovements } from '../api';
import { historyColumns } from './movement-columns';

interface StockHistoryModalProps {
  /** Archived products have a history too (the Archived page reuses this). */
  product: Pick<ProductDto, '_id' | 'title'>;
  onClose: () => void;
}

export function StockHistoryModal({ product, onClose }: StockHistoryModalProps) {
  const { isAdmin } = useMe();
  const [params, setParams] = useState({ page: 1, limit: DEFAULT_PAGE_SIZE as number });
  const history = useProductMovements(product._id, params);
  const columns = useMemo(() => historyColumns(isAdmin), [isAdmin]);

  useEffect(() => {
    if (history.error) toastError(history.error);
  }, [history.error]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>تاریخچه موجودی</DialogTitle>
          <DialogDescription>{product.title}</DialogDescription>
        </DialogHeader>
        {history.isError && !history.data ? (
          <EmptyState
            icon={TriangleAlertIcon}
            title="تاریخچه دریافت نشد"
            action={<Button onClick={() => void history.refetch()}>تلاش دوباره</Button>}
          />
        ) : (
          <DataTable
            columns={columns}
            data={history.data?.items}
            isLoading={history.isPending}
            getRowId={(row) => row._id}
            page={params.page}
            limit={params.limit}
            total={history.data?.total ?? 0}
            totalPages={history.data?.totalPages ?? 0}
            onPageChange={(page) => setParams((p) => ({ ...p, page }))}
            onLimitChange={(limit) => setParams({ page: 1, limit })}
            emptyState={<EmptyState icon={HistoryIcon} title="هنوز گردشی برای این کالا ثبت نشده است" />}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
