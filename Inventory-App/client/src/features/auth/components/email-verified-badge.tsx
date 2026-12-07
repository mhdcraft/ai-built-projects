import { MailCheckIcon, MailWarningIcon } from 'lucide-react';
import { ToneBadge } from '@/components/tone-badge';

export function EmailVerifiedBadge({ verified }: { verified: boolean }) {
  return (
    <ToneBadge tone={verified ? 'success' : 'warning'} icon={verified ? MailCheckIcon : MailWarningIcon}>
      {verified ? 'تأیید شده' : 'تأیید نشده'}
    </ToneBadge>
  );
}
