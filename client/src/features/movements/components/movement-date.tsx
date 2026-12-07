import type { MovementDto } from '@inv/shared';
import { formatJalali } from '@/lib/format';

/** Recorded this long after it happened, a movement counts as backdated. */
const BACKDATED_AFTER_MS = 5 * 60 * 1000;

export function MovementDate({ movement }: { movement: MovementDto }) {
  const backdated = Date.parse(movement.createdAt) - Date.parse(movement.occurredAt) > BACKDATED_AFTER_MS;
  return (
    <div>
      {formatJalali(movement.occurredAt)}
      {/* «Before → after» is the stock when it was recorded, which this explains. */}
      {backdated && (
        <p className="text-xs text-muted-foreground">ثبت‌شده در {formatJalali(movement.createdAt)}</p>
      )}
    </div>
  );
}
