import { ToneBadge } from '@/components/tone-badge';

export function EmailVerifiedBadge({ verified }: { verified: boolean }) {
  return (
    <ToneBadge tone={verified ? 'success' : 'warning'}>{verified ? 'تأیید شده' : 'تأیید نشده'}</ToneBadge>
  );
}
