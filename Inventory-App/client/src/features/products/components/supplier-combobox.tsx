import type { ProductSupplierRef } from '@inv/shared';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSupplierOptions } from '@/features/suppliers/api';
import { cn } from '@/lib/utils';

interface SupplierComboboxProps {
  /** Supplier id, or '' for none. */
  value: string;
  onChange: (value: string) => void;
  /**
   * The product's current supplier. When it was archived later it is not among the active options,
   * so it is shown here, tagged, instead of looking like «no supplier».
   */
  current: ProductSupplierRef | null;
  disabled?: boolean;
  /** Accessible name of the select. */
  label?: string;
  /** False where a supplier is required (Receive): there is no «no supplier» choice. */
  allowNone?: boolean;
}

/** Searchable default-supplier select over the active suppliers (`/suppliers/options`). */
export function SupplierCombobox({
  value,
  onChange,
  current,
  disabled,
  label = 'تأمین‌کننده پیش‌فرض',
  allowNone = true,
}: SupplierComboboxProps) {
  const [open, setOpen] = useState(false);
  const options = useSupplierOptions();

  const active = options.data ?? [];
  const archivedCurrent = current?.isArchived ? current : null;
  const selectedName =
    active.find((s) => s._id === value)?.name ??
    (archivedCurrent?._id === value ? archivedCurrent.name : undefined);

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={label}
          disabled={disabled}
          className="w-full justify-between border-input font-normal"
        >
          <span className={cn('truncate', !selectedName && 'text-muted-foreground')}>
            {selectedName ?? (allowNone ? 'بدون تأمین‌کننده' : 'انتخاب تأمین‌کننده')}
            {archivedCurrent?._id === value && value !== '' && ' (بایگانی‌شده)'}
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="جستجوی تأمین‌کننده" />
          <CommandList>
            <CommandEmpty>تأمین‌کننده‌ای پیدا نشد</CommandEmpty>
            <CommandGroup>
              {allowNone && (
                <CommandItem value="__none__ بدون تأمین‌کننده" onSelect={() => choose('')}>
                  <CheckIcon
                    className={cn('size-4', value === '' ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  بدون تأمین‌کننده
                </CommandItem>
              )}
              {archivedCurrent && (
                // Kept visible but not selectable: an archived supplier cannot be newly set.
                <CommandItem value={`${archivedCurrent.name} بایگانی`} disabled>
                  <CheckIcon
                    className={cn('size-4', value === archivedCurrent._id ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {archivedCurrent.name} (بایگانی‌شده)
                </CommandItem>
              )}
              {active.map((supplier) => (
                <CommandItem key={supplier._id} value={supplier.name} onSelect={() => choose(supplier._id)}>
                  <CheckIcon
                    className={cn('size-4', value === supplier._id ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {supplier.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
