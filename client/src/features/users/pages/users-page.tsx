import { USER_STATUSES, usersQuerySchema, type UserDto, type UserStatus } from '@inv/shared';
import { SearchIcon, TriangleAlertIcon, UsersIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/api';
import { toastError } from '@/features/auth/form-errors';
import { useUrlState } from '@/lib/url-state';
import { useUsers } from '../api';
import { UserActionDialog } from '../components/user-action-dialog';
import type { UserRowAction } from '../components/row-actions';
import { userColumns } from '../components/user-columns';
import { USER_STATUS_LABELS_FA } from '../labels';

const SEARCH_DEBOUNCE_MS = 300;

const EMPTY_TITLES: Record<UserStatus, string> = {
  pending: 'درخواست ثبت‌نامی در انتظار نیست',
  active: 'کاربر فعالی وجود ندارد',
  rejected: 'کاربر ردشده‌ای وجود ندارد',
};

export function UsersPage() {
  const { user: me } = useMe();
  const [params, setParams] = useUrlState(usersQuerySchema);
  const { status, page, limit, search, sort, order } = params;
  const users = useUsers(params);
  const [searchText, setSearchText] = useState(search ?? '');
  const [target, setTarget] = useState<{ user: UserDto; action: UserRowAction } | null>(null);

  // The URL also changes from outside (sidebar link, Back): the box must follow it, or the debounce
  // below would write the old text back. Our own writes already match the box and leave it alone.
  const [urlSearch, setUrlSearch] = useState(search);
  if (search !== urlSearch) {
    setUrlSearch(search);
    if ((search ?? '') !== searchText.trim()) setSearchText(search ?? '');
  }

  useEffect(() => {
    const next = searchText.trim();
    // Writing an unchanged search would send the reader back to page 1.
    if (next === (search ?? '')) return;
    const timer = setTimeout(() => setParams({ search: next }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, search, setParams]);

  // An action can empty the last page; step back instead of showing an empty table.
  const totalPages = users.data?.totalPages;
  useEffect(() => {
    if (!users.isPlaceholderData && totalPages && page > totalPages) setParams({ page: totalPages });
  }, [users.isPlaceholderData, totalPages, page, setParams]);

  useEffect(() => {
    if (users.error) toastError(users.error);
  }, [users.error]);

  const columns = useMemo(
    () => userColumns(me?._id, (user, action) => setTarget({ user, action })),
    [me?._id],
  );

  return (
    <>
      <PageHeader title="کاربران" description="تأیید ثبت‌نام‌ها و مدیریت دسترسی‌ها" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={status} onValueChange={(value) => setParams({ status: value })}>
          <TabsList>
            {USER_STATUSES.map((value) => (
              <TabsTrigger key={value} value={value}>
                {USER_STATUS_LABELS_FA[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            className="ps-9"
            placeholder="جستجوی نام یا ایمیل"
            aria-label="جستجوی کاربر"
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
      </div>

      {users.isError && !users.data ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="فهرست کاربران دریافت نشد"
          action={<Button onClick={() => void users.refetch()}>تلاش دوباره</Button>}
        />
      ) : (
        <DataTable
          columns={columns}
          data={users.data?.items}
          isLoading={users.isPending}
          getRowId={(row) => row._id}
          page={page}
          limit={limit}
          total={users.data?.total ?? 0}
          totalPages={users.data?.totalPages ?? 0}
          sort={sort}
          order={order}
          onSortChange={(next) => setParams({ sort: next?.sort, order: next?.order })}
          onPageChange={(next) => setParams({ page: next })}
          onLimitChange={(next) => setParams({ limit: next })}
          emptyState={
            search ? (
              <EmptyState
                icon={SearchIcon}
                title="کاربری با این جستجو پیدا نشد"
                action={
                  <Button variant="outline" onClick={() => setSearchText('')}>
                    پاک کردن جستجو
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={UsersIcon}
                title={EMPTY_TITLES[status]}
                action={
                  <Button variant="outline" onClick={() => void users.refetch()}>
                    بارگذاری دوباره
                  </Button>
                }
              />
            )
          }
        />
      )}

      {target && <UserActionDialog {...target} onClose={() => setTarget(null)} />}
    </>
  );
}
