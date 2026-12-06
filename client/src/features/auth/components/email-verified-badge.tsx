import { Badge } from '@/components/ui/badge';

export function EmailVerifiedBadge({ verified }: { verified: boolean }) {
  return <Badge variant={verified ? 'secondary' : 'outline'}>{verified ? 'تأیید شده' : 'تأیید نشده'}</Badge>;
}
