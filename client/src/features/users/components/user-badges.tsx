import type { UserStatus } from '@inv/shared';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { USER_STATUS_LABELS_FA } from '../labels';

// The same shades as the stock badges, so a colour means the same thing across the app.
const TONES = {
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

const STATUS_TONES: Record<UserStatus, string> = {
  pending: TONES.amber,
  active: TONES.green,
  rejected: TONES.red,
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant="outline" className={cn('border-transparent', STATUS_TONES[status])}>
      {USER_STATUS_LABELS_FA[status]}
    </Badge>
  );
}

export function EmailVerifiedBadge({ verified }: { verified: boolean }) {
  return (
    <Badge variant="outline" className={cn('border-transparent', verified ? TONES.green : TONES.red)}>
      {verified ? 'تأیید شده' : 'تأیید نشده'}
    </Badge>
  );
}
