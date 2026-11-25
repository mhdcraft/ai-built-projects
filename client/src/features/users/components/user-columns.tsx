import type { UserDto } from '@inv/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { formatJalali } from '@/lib/format';
import { ROLE_LABELS_FA, USER_STATUS_LABELS_FA } from '../labels';
import { RowActions, type UserRowAction } from './row-actions';

/** An Admin cannot act on their own account, so that row has no buttons. */
export function userColumns(
  myId: string | undefined,
  onAction: (user: UserDto, action: UserRowAction) => void,
): ColumnDef<UserDto, unknown>[] {
  return [
    { id: 'name', header: 'نام', cell: ({ row }) => row.original.name },
    {
      id: 'email',
      header: 'ایمیل',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span dir="ltr">{row.original.email}</span>
          <Badge variant={row.original.emailVerified ? 'secondary' : 'outline'}>
            {row.original.emailVerified ? 'تأیید شده' : 'تأیید نشده'}
          </Badge>
        </div>
      ),
    },
    {
      id: 'telegram',
      header: 'تلگرام',
      cell: ({ row }) => {
        const { telegramLinked, telegramUsername } = row.original;
        if (telegramUsername) return <span dir="ltr">@{telegramUsername}</span>;
        return telegramLinked ? 'متصل' : '—';
      },
    },
    { id: 'role', header: 'نقش', cell: ({ row }) => ROLE_LABELS_FA[row.original.role] },
    { id: 'status', header: 'وضعیت', cell: ({ row }) => USER_STATUS_LABELS_FA[row.original.status] },
    { id: 'createdAt', header: 'تاریخ ثبت‌نام', cell: ({ row }) => formatJalali(row.original.createdAt) },
    {
      id: 'actions',
      header: 'عملیات',
      cell: ({ row }) =>
        row.original._id === myId ? (
          <span className="text-muted-foreground">حساب شما</span>
        ) : (
          <RowActions user={row.original} onAction={(action) => onAction(row.original, action)} />
        ),
    },
  ];
}
