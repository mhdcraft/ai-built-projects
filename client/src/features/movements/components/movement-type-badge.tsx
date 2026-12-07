import type { MovementType } from '@inv/shared';
import { ArrowDownToLineIcon, ArrowUpFromLineIcon, DiffIcon, FlagIcon, type LucideIcon } from 'lucide-react';
import { ToneBadge } from '@/components/tone-badge';
import { MOVEMENT_TYPE_LABELS_FA, MOVEMENT_TYPE_TONES } from '../labels';

const TYPE_ICONS: Record<MovementType, LucideIcon> = {
  initial: FlagIcon,
  receive: ArrowDownToLineIcon,
  ship: ArrowUpFromLineIcon,
  adjustment: DiffIcon,
};

export function MovementTypeBadge({ type }: { type: MovementType }) {
  return (
    <ToneBadge tone={MOVEMENT_TYPE_TONES[type]} icon={TYPE_ICONS[type]}>
      {MOVEMENT_TYPE_LABELS_FA[type]}
    </ToneBadge>
  );
}
