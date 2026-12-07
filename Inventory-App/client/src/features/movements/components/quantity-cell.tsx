import { fitsUnitPrecision, toLatinNumber, unitPrecisionMessage, type ProductDto } from '@inv/shared';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { QuantityText } from '@/components/quantity-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { toPersianDigits } from '@/lib/format';
import { useAdjustStock } from '../api';
import { SignedQuantity, Transition } from './stock-change';

const round = (value: number) => Number(value.toFixed(2));

/** The typed net change; NaN while it is not a number yet. An empty box is 0. */
function parseChange(text: string): number {
  const normalised = toLatinNumber(text).replace('−', '-');
  return normalised === '' ? 0 : Number(normalised);
}

/** The quantity with inline − and +, which collect one signed correction in a popover. */
export function QuantityCell({ product }: { product: ProductDto }) {
  const { unit, quantity, title } = product;
  const step = unit === 'kg' ? 0.5 : 1;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [description, setDescription] = useState('');
  const anchor = useRef<HTMLDivElement>(null);
  const adjust = useAdjustStock(product);

  const change = parseChange(text);
  const isNumber = Number.isFinite(change);
  const result = isNumber ? round(quantity + change) : quantity;
  let error: string | null = null;
  if (!isNumber) error = 'عدد معتبر وارد کنید';
  else if (!fitsUnitPrecision(change, unit)) error = unitPrecisionMessage(unit);
  else if (quantity + change < 0) error = 'موجودی نمی‌تواند منفی شود';
  const canSave = !error && change !== 0 && !adjust.isPending;
  const canStepDown = isNumber && round(result - step) >= 0;

  const stepBy = (delta: number) => setText(toPersianDigits(round((isNumber ? change : 0) + delta)));

  // The cell's own buttons: the first click opens with one step, later clicks add to it.
  const press = (direction: 1 | -1) => {
    if (open) {
      stepBy(direction * step);
      return;
    }
    // A remainder smaller than a step (0.25 kg) can still be taken to zero.
    setText(toPersianDigits(direction === 1 ? step : -Math.min(step, quantity)));
    setDescription('');
    setOpen(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    adjust.mutate({ change, description: description.trim() });
    setOpen(false);
  };

  return (
    // Escape and outside clicks close the popover, which discards the pending change.
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={anchor} className="inline-flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-xs"
            aria-label={`کم کردن موجودی ${title}`}
            disabled={adjust.isPending || (open ? !canStepDown : quantity <= 0)}
            onClick={() => press(-1)}
          >
            <MinusIcon />
          </Button>
          <QuantityText value={quantity} unit={unit} className="min-w-20 text-center font-bold" />
          <Button
            variant="outline"
            size="icon-xs"
            aria-label={`افزودن به موجودی ${title}`}
            disabled={adjust.isPending}
            onClick={() => press(1)}
          >
            <PlusIcon />
          </Button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        className="w-64"
        onInteractOutside={(event) => {
          // A click on this cell's buttons adds to the pending change instead of discarding it.
          if (anchor.current?.contains(event.target as Node)) event.preventDefault();
        }}
      >
        <form onSubmit={save} className="space-y-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="کم کردن"
              disabled={!canStepDown}
              onClick={() => stepBy(-step)}
            >
              <MinusIcon />
            </Button>
            <Input
              dir="ltr"
              inputMode="decimal"
              className="text-center"
              aria-label="مقدار تغییر"
              aria-invalid={Boolean(error)}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="افزودن"
              onClick={() => stepBy(step)}
            >
              <PlusIcon />
            </Button>
          </div>
          <p className="text-center text-sm" aria-live="polite">
            {error ? (
              <span className="text-destructive">{error}</span>
            ) : (
              <Transition from={<SignedQuantity value={change} unit={unit} />} to={result} unit={unit} />
            )}
          </p>
          <Textarea
            rows={2}
            maxLength={300}
            aria-label="توضیحات"
            placeholder="توضیحات (اختیاری)"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" size="sm" disabled={!canSave}>
              ذخیره
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
