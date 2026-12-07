import type { UserStatus } from '@inv/shared';
import { CircleCheckIcon, CircleXIcon, ClockIcon, type LucideIcon } from 'lucide-react';
import { ToneBadge, type BadgeTone } from '@/components/tone-badge';
import { USER_STATUS_LABELS_FA } from '../labels';

const STATUS_LOOK: Record<UserStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  pending: { tone: 'warning', icon: ClockIcon },
  active: { tone: 'success', icon: CircleCheckIcon },
  rejected: { tone: 'danger', icon: CircleXIcon },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <ToneBadge {...STATUS_LOOK[status]}>{USER_STATUS_LABELS_FA[status]}</ToneBadge>;
}

export { EmailVerifiedBadge } from '@/features/auth/components/email-verified-badge';
