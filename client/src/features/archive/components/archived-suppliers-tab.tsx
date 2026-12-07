import type { ArchivedSupplierDto, ArchivedSuppliersQuery } from '@inv/shared';
import { ArchiveIcon, TriangleAlertIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/api';
import { useArchivedSuppliers } from '../api';
import { useListEffects } from '../use-list-effects';
import { ArchiveDialog } from './archive-dialog';
import { archivedSupplierColumns } from './archived-columns';

interface TabProps {
  params: ArchivedSuppliersQuery;
  setParams: (patch: Record<string, string | number | undefined>) => void;
}

export function ArchivedSuppliersTab({ params, setParams }: TabProps) {
  const { isAdmin } = useMe();
  const { page, limit } = params;
  const suppliers = useArchivedSuppliers({ page, limit });
  const [restoring, setRestoring] = useState<ArchivedSupplierDto | null>(null);
  useListEffects(suppliers, page, (next) => setParams({ page: next }));

  const columns = useMemo(() => archivedSupplierColumns({ isAdmin, onRestore: setRestoring }), [isAdmin]);

  return (
    <>
      {suppliers.isError && !suppliers.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="تأمین‌کنندگان بایگانی‌شده دریافت نشدند"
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
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          emptyState={
            <EmptyState
              icon={ArchiveIcon}
              title="تأمین‌کننده بایگانی‌شده‌ای وجود ندارد"
              action={
                <Button variant="outline" asChild>
                  <Link to="/suppliers">مشاهده تأمین‌کنندگان</Link>
                </Button>
              }
            />
          }
        />
      )}

      {restoring && (
        <ArchiveDialog
          target={{ resource: 'suppliers', action: 'restore', item: restoring }}
          onClose={() => setRestoring(null)}
        />
      )}
    </>
  );
}
