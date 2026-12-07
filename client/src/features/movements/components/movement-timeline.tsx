import { UNIT_LABELS_FA, type MovementDto, type MovementType } from '@inv/shared';
import { MoneyText } from '@/components/money-text';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MovementDate } from './movement-date';
import { MovementTypeBadge } from './movement-type-badge';
import { SignedQuantity, Transition } from './stock-change';

const NODE_TONES: Record<MovementType, string> = {
  initial: 'border-input',
  receive: 'border-success',
  ship: 'border-info',
  adjustment: 'border-adjust',
};

/**
 * The balance line: newest first, each entry hanging from the stock it left behind, joined into one
 * running balance. Shows what the history table shows.
 */
export function MovementTimeline({ movements, isAdmin }: { movements: MovementDto[]; isAdmin: boolean }) {
  return (
    <ol>
      {movements.map((movement) => {
        const { unit } = movement.product;
        const party = movement.supplier?.name || movement.customer;
        return (
          <li key={movement._id} className="group flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'flex h-9 min-w-14 items-center justify-center rounded-md border-2 bg-card px-1.5 text-base font-extrabold',
                  NODE_TONES[movement.type],
                )}
                aria-label={`موجودی پس از ثبت: ${formatNumber(movement.quantityAfter, 2)}`}
              >
                {formatNumber(movement.quantityAfter, unit === 'kg' ? 2 : 0)}
              </span>
              <span className="w-0.5 flex-1 bg-border group-last:hidden" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 space-y-1 pb-5 text-sm">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <MovementTypeBadge type={movement.type} />
                <span className="font-bold">
                  <SignedQuantity value={movement.change} unit={unit} /> {UNIT_LABELS_FA[unit]}
                </span>
                <span className="text-muted-foreground">
                  <Transition from={movement.quantityBefore} to={movement.quantityAfter} unit={unit} />
                </span>
              </div>
              <div className="text-muted-foreground">
                <MovementDate movement={movement} />
              </div>
              <dl className="flex flex-wrap gap-x-5 gap-y-0.5">
                {party && (
                  <div className="flex gap-1.5">
                    <dt className="text-muted-foreground">تأمین‌کننده / مشتری</dt>
                    <dd>{party}</dd>
                  </div>
                )}
                {/* Admin only, like the table column. */}
                {isAdmin && movement.type === 'receive' && movement.unitCost !== undefined && (
                  <div className="flex gap-1.5">
                    <dt className="text-muted-foreground">قیمت خرید واحد</dt>
                    <dd>
                      <MoneyText value={movement.unitCost} />
                    </dd>
                  </div>
                )}
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">ثبت‌کننده</dt>
                  <dd>{movement.createdBy.name}</dd>
                </div>
              </dl>
              {movement.description && (
                <p className="rounded-md bg-muted px-2.5 py-1.5 break-words">{movement.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
