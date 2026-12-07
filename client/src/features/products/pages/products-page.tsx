import { productsQuerySchema, STOCK_STATUSES } from '@inv/shared';
import type { ProductDto } from '@inv/shared';
import { PackageIcon, PlusIcon, SearchIcon, TriangleAlertIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArchiveDialog } from '@/features/archive/components/archive-dialog';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useCategories } from '@/features/categories/api';
import { AdjustStockModal } from '@/features/movements/components/adjust-stock-modal';
import { StockHistoryModal } from '@/features/movements/components/stock-history-modal';
import { useSupplierOptions } from '@/features/suppliers/api';
import { STOCK_STATUS_LABELS_FA } from '@/lib/stock-status';
import { useUrlState } from '@/lib/url-state';
import { useProducts } from '../api';
import { productColumns } from '../components/product-columns';
import { ProductModal } from '../components/product-modal';
import { useSearchBox } from '../use-search-box';

type ModalState =
  | { kind: 'form'; product?: ProductDto }
  | { kind: 'adjust' | 'history' | 'archive'; product: ProductDto }
  | null;

const STATUS_OPTIONS = STOCK_STATUSES.map((status) => ({
  value: status,
  label: STOCK_STATUS_LABELS_FA[status],
}));

export function ProductsPage() {
  const { isAdmin } = useMe();
  const [params, setParams] = useUrlState(productsQuerySchema);
  const { page, limit, search, sort, order, category, supplier, stockStatus } = params;
  const products = useProducts(params);
  const categories = useCategories();
  const suppliers = useSupplierOptions();
  const [modal, setModal] = useState<ModalState>(null);
  const [searchText, setSearchText] = useSearchBox(search, (value) => setParams({ search: value }));

  // A change elsewhere can leave the current page past the end; step back instead of an empty table.
  const totalPages = products.data?.totalPages;
  useEffect(() => {
    if (!products.isPlaceholderData && totalPages && page > totalPages) setParams({ page: totalPages });
  }, [products.isPlaceholderData, totalPages, page, setParams]);

  useEffect(() => {
    if (products.error) toastError(products.error);
  }, [products.error]);

  const columns = useMemo(
    () =>
      productColumns({
        isAdmin,
        onEdit: (product) => setModal({ kind: 'form', product }),
        onAdjust: (product) => setModal({ kind: 'adjust', product }),
        onHistory: (product) => setModal({ kind: 'history', product }),
        onArchive: (product) => setModal({ kind: 'archive', product }),
      }),
    [isAdmin],
  );
  const categoryOptions = (categories.data ?? []).map((c) => ({ value: c._id, label: c.title }));
  const supplierOptions = (suppliers.data ?? []).map((s) => ({ value: s._id, label: s.name }));
  const hasFilters = Boolean(search || category || supplier || stockStatus);

  const newButton = (
    <Button onClick={() => setModal({ kind: 'form' })}>
      <PlusIcon /> کالای جدید
    </Button>
  );

  return (
    <>
      <PageHeader title="کالاها" description="فهرست کالاهای فعال" actions={newButton} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            className="ps-9"
            placeholder="جستجوی عنوان یا کد کالا"
            aria-label="جستجوی کالا"
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        <FilterSelect
          label="فیلتر دسته‌بندی"
          allLabel="همه دسته‌بندی‌ها"
          value={category}
          options={categoryOptions}
          onChange={(value) => setParams({ category: value })}
        />
        <FilterSelect
          label="فیلتر تأمین‌کننده"
          allLabel="همه تأمین‌کنندگان"
          value={supplier}
          options={supplierOptions}
          onChange={(value) => setParams({ supplier: value })}
        />
        <FilterSelect
          label="فیلتر وضعیت موجودی"
          allLabel="همه وضعیت‌ها"
          value={stockStatus}
          options={STATUS_OPTIONS}
          onChange={(value) => setParams({ stockStatus: value })}
        />
      </div>

      {products.isError && !products.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="فهرست کالاها دریافت نشد"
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
          sort={sort}
          order={order}
          onSortChange={(next) => setParams({ sort: next?.sort, order: next?.order })}
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          emptyState={
            hasFilters ? (
              <EmptyState
                icon={SearchIcon}
                title="کالایی با این جستجو یا فیلتر پیدا نشد"
                action={
                  <Button
                    variant="outline"
                    onClick={() =>
                      setParams({
                        search: '',
                        category: undefined,
                        supplier: undefined,
                        stockStatus: undefined,
                      })
                    }
                  >
                    پاک کردن فیلترها
                  </Button>
                }
              />
            ) : (
              <EmptyState icon={PackageIcon} title="هنوز کالایی ثبت نشده است" action={newButton} />
            )
          }
        />
      )}

      {modal?.kind === 'form' && <ProductModal product={modal.product} onClose={() => setModal(null)} />}
      {modal?.kind === 'adjust' && (
        <AdjustStockModal product={modal.product} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'history' && (
        <StockHistoryModal product={modal.product} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'archive' && (
        <ArchiveDialog
          target={{ resource: 'products', action: 'archive', item: modal.product }}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
