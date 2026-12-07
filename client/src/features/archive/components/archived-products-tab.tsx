import type { ArchivedProductDto, ArchivedProductsQuery } from '@inv/shared';
import { ArchiveIcon, SearchIcon, TriangleAlertIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/auth/api';
import { StockHistoryModal } from '@/features/movements/components/stock-history-modal';
import { useSearchBox } from '@/features/products/use-search-box';
import { useArchivedProducts } from '../api';
import { useListEffects } from '../use-list-effects';
import { ArchiveDialog } from './archive-dialog';
import { archivedProductColumns } from './archived-columns';

type ModalState = { kind: 'history' | 'restore'; product: ArchivedProductDto } | null;

interface TabProps {
  params: ArchivedProductsQuery;
  setParams: (patch: Record<string, string | number | undefined>) => void;
}

export function ArchivedProductsTab({ params, setParams }: TabProps) {
  const { isAdmin } = useMe();
  const { page, limit, search } = params;
  const products = useArchivedProducts(params);
  const [modal, setModal] = useState<ModalState>(null);
  const [searchText, setSearchText] = useSearchBox(search, (value) => setParams({ search: value }));
  useListEffects(products, page, (next) => setParams({ page: next }));

  const columns = useMemo(
    () =>
      archivedProductColumns({
        isAdmin,
        onHistory: (product) => setModal({ kind: 'history', product }),
        onRestore: (product) => setModal({ kind: 'restore', product }),
      }),
    [isAdmin],
  );

  return (
    <>
      <div className="relative mb-4 w-full sm:w-72">
        <SearchIcon
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          className="ps-9"
          placeholder="جستجوی عنوان یا کد کالا"
          aria-label="جستجوی کالای بایگانی‌شده"
          maxLength={100}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>

      {products.isError && !products.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="کالاهای بایگانی‌شده دریافت نشد"
          action={<Button onClick={() => void products.refetch()}>تلاش دوباره</Button>}
        />
      ) : (
        <DataTable
          columns={columns}
          data={products.data?.items}
          isLoading={products.isPending}
          getRowId={(row) => row._id}
          page={page}
          limit={limit}
          total={products.data?.total ?? 0}
          totalPages={products.data?.totalPages ?? 0}
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          emptyState={
            search ? (
              <EmptyState
                icon={SearchIcon}
                title="کالایی با این جستجو پیدا نشد"
                action={
                  <Button variant="outline" onClick={() => setSearchText('')}>
                    پاک کردن جستجو
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={ArchiveIcon}
                title="کالای بایگانی‌شده‌ای وجود ندارد"
                action={
                  <Button variant="outline" asChild>
                    <Link to="/products">مشاهده کالاها</Link>
                  </Button>
                }
              />
            )
          }
        />
      )}

      {modal?.kind === 'history' && (
        <StockHistoryModal product={modal.product} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'restore' && (
        <ArchiveDialog
          target={{ resource: 'products', action: 'restore', item: modal.product }}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
