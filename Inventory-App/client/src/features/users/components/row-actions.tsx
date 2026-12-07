import type { UserDto } from '@inv/shared';
import { Button } from '@/components/ui/button';

export type UserRowAction = 'approve' | 'reject' | 'block' | 'reactivate' | 'role';

const UNVERIFIED_REASON = 'ابتدا کاربر باید ایمیل خود را تأیید کند';

export function RowActions({ user, onAction }: { user: UserDto; onAction: (action: UserRowAction) => void }) {
  // Approve and re-activate stay visible but disabled until the email is verified.
  const activate = (action: 'approve' | 'reactivate', label: string) => (
    <span title={user.emailVerified ? undefined : UNVERIFIED_REASON}>
      <Button size="sm" disabled={!user.emailVerified} onClick={() => onAction(action)}>
        {label}
      </Button>
    </span>
  );

  return (
    <div className="flex items-center gap-2">
      {user.status === 'pending' && (
        <>
          {activate('approve', 'تأیید')}
          <Button size="sm" variant="outline" onClick={() => onAction('reject')}>
            رد
          </Button>
        </>
      )}
      {user.status === 'active' && (
        <>
          <Button size="sm" variant="outline" onClick={() => onAction('role')}>
            تغییر نقش
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAction('block')}>
            مسدود کردن
          </Button>
        </>
      )}
      {user.status === 'rejected' && activate('reactivate', 'فعال‌سازی دوباره')}
    </div>
  );
}
