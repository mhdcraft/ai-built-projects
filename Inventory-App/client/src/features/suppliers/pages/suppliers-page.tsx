import { suppliersQuerySchema, type SupplierDto } from '@inv/shared';
import { PlusIcon, SearchIcon, TriangleAlertIcon, TruckIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArchiveDialog } from '@/features/archive/components/archive-dialog';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useUrlState } from '@/lib/url-state';
import { useSuppliers } from '../api';
import { supplierColumns } from '../components/supplier-columns';
import { SupplierModal } from '../components/supplier-modal';

const SEARCH_DEBOUNCE_MS = 300;

type ModalState = { supplier?: SupplierDto } | null;

export function SuppliersPage() {
  const { isAdmin } = useMe();
  const navigate = useNavigate();
  const [params, setParams] = useUrlState(suppliersQuerySchema);
  const { page, limit, search, sort, order } = params;
  const suppliers = useSuppliers(params);
  const [searchText, setSearchText] = useState(search ?? '');
  const [modal, setModal] = useState<ModalState>(null);
  const [archiving, setArchiving] = useState<SupplierDto | null>(null);

  // The URL also changes from outside (Back, a link): the box must follow it, or the debounce below
  // would write the old text back.
  const [urlSearch, setUrlSearch] = useState(search);
  if (search !== urlSearch) {
    setUrlSearch(search);
    if ((search ?? '') !== searchText.trim()) setSearchText(search ?? '');
  }

  useEffect(() => {
    const next = searchText.trim();
    if (next === (search ?? '')) return;
    const timer = setTimeout(() => setParams({ search: next }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, search, setParams]);

  // Saving can leave the current page past the end; step back instead of showing an empty table.
  const totalPages = suppliers.data?.totalPages;
  useEffect(() => {
    if (!suppliers.isPlaceholderData && totalPages && page > totalPages) setParams({ page: totalPages });
  }, [suppliers.isPlaceholderData, totalPages, page, setParams]);

  useEffect(() => {
    if (suppliers.error) toastError(suppliers.error);
  }, [suppliers.error]);

  const columns = useMemo(
    () => supplierColumns({ isAdmin, onEdit: (supplier) => setModal({ supplier }), onArchive: setArchiving }),
    [isAdmin],
  );

  const newButton = (
    <Button onClick={() => setModal({})}>
      <PlusIcon /> تأمین‌کننده جدید
    </Button>
  );

  return (
    <>
      <PageHeader title="تأمین‌کنندگان" description="فهرست تأمین‌کنندگان فعال" actions={newButton} />

      <div className="mb-4">
        <div className="relative w-full sm:w-80">
          <SearchIcon
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            className="ps-9"
            placeholder="جستجوی نام، تلفن یا ایمیل"
            aria-label="جستجوی تأمین‌کننده"
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
      </div>

      {suppliers.isError && !suppliers.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="فهرست تأمین‌کنندگان دریافت نشد"
          action={<Button onClick={() => void suppliers.refetch()}>تلاش دوباره</Button>}
        />
      ) : (
        <DataTable
          columns={columns}
          data={suppliers.data?.items}
          isLoading={suppliers.isPending}
          getRowId={(row) => row._id}
          page={page}
          limit={limit}
          total={suppliers.data?.total ?? 0}
          totalPages={suppliers.data?.totalPages ?? 0}
          sort={sort}
          order={order}
          onSortChange={(next) => setParams({ sort: next?.sort, order: next?.order })}
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          onRowClick={(row) => void navigate(`/products?supplier=${row._id}`)}
          emptyState={
            search ? (
              <EmptyState
                icon={SearchIcon}
                title="تأمین‌کننده‌ای با این جستجو پیدا نشد"
                action={
                  <Button variant="outline" onClick={() => setSearchText('')}>
                    پاک کردن جستجو
                  </Button>
                }
              />
            ) : (
              <EmptyState icon={TruckIcon} title="هنوز تأمین‌کننده‌ای ثبت نشده است" action={newButton} />
            )
          }
        />
      )}

      {modal && <SupplierModal supplier={modal.supplier} onClose={() => setModal(null)} />}
      {archiving && (
        <ArchiveDialog
          target={{ resource: 'suppliers', action: 'archive', item: archiving }}
          onClose={() => setArchiving(null)}
        />
      )}
    </>
  );
}
