import { MOVEMENT_TYPES, movementsQuerySchema } from '@inv/shared';
import { ArrowLeftRightIcon, SearchIcon, TriangleAlertIcon } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FilterBar } from '@/components/filter-bar';
import { FilterSelect } from '@/components/filter-select';
import { JalaliDatePicker } from '@/components/jalali-date-picker';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useCategories } from '@/features/categories/api';
import { useSupplierOptions } from '@/features/suppliers/api';
import { useUrlState } from '@/lib/url-state';
import { useMovementCreators, useMovements } from '../api';
import { movementColumns } from '../components/movement-columns';
import { ProductFilter } from '../components/product-filter';
import { MOVEMENT_TYPE_LABELS_FA } from '../labels';

// «To» includes the whole picked day.
function endOfDay(value: string): string {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

const NO_FILTERS = {
  type: undefined,
  product: undefined,
  category: undefined,
  supplier: undefined,
  createdBy: undefined,
  from: undefined,
  to: undefined,
};

export function MovementsPage() {
  const { isAdmin } = useMe();
  const [params, setParams] = useUrlState(movementsQuerySchema);
  const { page, limit, type, product, category, supplier, createdBy, from, to } = params;
  const movements = useMovements(params);
  const categories = useCategories();
  const suppliers = useSupplierOptions();
  const creators = useMovementCreators();
  const columns = useMemo(() => movementColumns(isAdmin), [isAdmin]);

  // A change elsewhere can leave the current page past the end; step back instead of an empty table.
  const totalPages = movements.data?.totalPages;
  useEffect(() => {
    if (!movements.isPlaceholderData && totalPages && page > totalPages) setParams({ page: totalPages });
  }, [movements.isPlaceholderData, totalPages, page, setParams]);

  useEffect(() => {
    if (movements.error) toastError(movements.error);
  }, [movements.error]);

  // A range that ends before it starts is not a valid query, so picking one end drops the other.
  const setFrom = (value: string | undefined) =>
    setParams({ from: value, ...(value && to && value > to && { to: undefined }) });
  const setTo = (value: string | undefined) => {
    const end = value && endOfDay(value);
    setParams({ to: end, ...(end && from && from > end && { from: undefined }) });
  };

  const hasFilters = Boolean(type || product || category || supplier || createdBy || from || to);

  return (
    <>
      <PageHeader title="گردش موجودی" description="همه ورودها، خروج‌ها و اصلاحات" />

      <FilterBar onClear={hasFilters ? () => setParams(NO_FILTERS) : undefined}>
        <ToggleGroup
          type="multiple"
          variant="outline"
          // Separate items: the joined style rounds the wrong corners in RTL.
          spacing={1}
          className="flex-wrap"
          aria-label="فیلتر نوع گردش"
          value={type ?? []}
          onValueChange={(value) => setParams({ type: value })}
        >
          {MOVEMENT_TYPES.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {MOVEMENT_TYPE_LABELS_FA[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ProductFilter value={product} onChange={(value) => setParams({ product: value })} />
        <FilterSelect
          label="فیلتر دسته‌بندی"
          allLabel="همه دسته‌بندی‌ها"
          value={category}
          options={(categories.data ?? []).map((c) => ({ value: c._id, label: c.title }))}
          onChange={(value) => setParams({ category: value })}
        />
        <FilterSelect
          label="فیلتر تأمین‌کننده"
          allLabel="همه تأمین‌کنندگان"
          value={supplier}
          options={(suppliers.data ?? []).map((s) => ({ value: s._id, label: s.name }))}
          onChange={(value) => setParams({ supplier: value })}
        />
        <FilterSelect
          label="فیلتر ثبت‌کننده"
          allLabel="همه کاربران"
          value={createdBy}
          options={(creators.data ?? []).map((u) => ({ value: u._id, label: u.name }))}
          onChange={(value) => setParams({ createdBy: value })}
        />
        <JalaliDatePicker
          className="w-full sm:w-44"
          value={from}
          onChange={setFrom}
          placeholder="از تاریخ"
          maxDate={new Date()}
          clearable
        />
        <JalaliDatePicker
          className="w-full sm:w-44"
          value={to}
          onChange={setTo}
          placeholder="تا تاریخ"
          maxDate={new Date()}
          clearable
        />
      </FilterBar>

      {movements.isError && !movements.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="گردش موجودی دریافت نشد"
          action={<Button onClick={() => void movements.refetch()}>تلاش دوباره</Button>}
        />
      ) : (
        <DataTable
          columns={columns}
          data={movements.data?.items}
          isLoading={movements.isPending}
          getRowId={(row) => row._id}
          page={page}
          limit={limit}
          total={movements.data?.total ?? 0}
          totalPages={movements.data?.totalPages ?? 0}
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          emptyState={
            hasFilters ? (
              <EmptyState
                icon={SearchIcon}
                title="گردشی با این فیلترها پیدا نشد"
                action={
                  <Button variant="outline" onClick={() => setParams(NO_FILTERS)}>
                    پاک کردن فیلترها
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={ArrowLeftRightIcon}
                title="هنوز گردشی ثبت نشده است"
                action={
                  <Button asChild>
                    <Link to="/products">رفتن به کالاها</Link>
                  </Button>
                }
              />
            )
          }
        />
      )}
    </>
  );
}
