import { DEFAULT_PAGE_SIZE, type ProductDto } from '@inv/shared';
import { HistoryIcon, TriangleAlertIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useProductMovements } from '../api';
import { historyColumns } from './movement-columns';
import { MovementTimeline } from './movement-timeline';

interface StockHistoryModalProps {
  /** Archived products have a history too (the Archived page reuses this). */
  product: Pick<ProductDto, '_id' | 'title'>;
  onClose: () => void;
}

const EMPTY = <EmptyState icon={HistoryIcon} title="هنوز گردشی برای این کالا ثبت نشده است" />;

/** One product's movements in a side drawer: as a balance timeline or as a table. */
export function StockHistoryModal({ product, onClose }: StockHistoryModalProps) {
  const { isAdmin } = useMe();
  const [params, setParams] = useState({ page: 1, limit: DEFAULT_PAGE_SIZE as number });
  const [view, setView] = useState('timeline');
  const history = useProductMovements(product._id, params);
  const columns = useMemo(() => historyColumns(isAdmin), [isAdmin]);

  useEffect(() => {
    if (history.error) toastError(history.error);
  }, [history.error]);

  const pageProps = {
    page: params.page,
    limit: params.limit,
    total: history.data?.total ?? 0,
    totalPages: history.data?.totalPages ?? 0,
    onPageChange: (page: number) => setParams((p) => ({ ...p, page })),
    onLimitChange: (limit: number) => setParams({ page: 1, limit }),
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      {/* `left` is the end side of a right-to-left page. */}
      <SheetContent side="left" className="w-full gap-0 bg-card sm:max-w-2xl">
        <SheetHeader className="border-b bg-band pe-12">
          <SheetTitle className="text-lg font-bold">تاریخچه موجودی</SheetTitle>
          <SheetDescription>{product.title}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="timeline">خط موجودی</TabsTrigger>
              <TabsTrigger value="table">جدول</TabsTrigger>
            </TabsList>
          </Tabs>
          {history.isError && !history.data ? (
            <EmptyState
              icon={TriangleAlertIcon}
              title="تاریخچه دریافت نشد"
              action={<Button onClick={() => void history.refetch()}>تلاش دوباره</Button>}
            />
          ) : view === 'table' ? (
            <DataTable
              // The timeline tab is the phone view; this one is asked for as a table.
              cards={false}
              columns={columns}
              data={history.data?.items}
              isLoading={history.isPending}
              getRowId={(row) => row._id}
              emptyState={EMPTY}
              {...pageProps}
            />
          ) : history.isPending ? (
            <div className="space-y-3" aria-busy>
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : history.data?.items.length === 0 ? (
            EMPTY
          ) : (
            <>
              <MovementTimeline movements={history.data?.items ?? []} isAdmin={isAdmin} />
              <Pagination {...pageProps} />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
