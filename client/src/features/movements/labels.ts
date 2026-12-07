import type { MovementType } from '@inv/shared';
import type { BadgeTone } from '@/components/tone-badge';

export const MOVEMENT_TYPE_LABELS_FA: Record<MovementType, string> = {
  initial: 'موجودی اولیه',
  receive: 'ورود',
  ship: 'خروج',
  adjustment: 'اصلاح',
};

export const MOVEMENT_TYPE_TONES: Record<MovementType, BadgeTone> = {
  initial: 'neutral',
  receive: 'success',
  ship: 'warning',
  adjustment: 'neutral',
};
