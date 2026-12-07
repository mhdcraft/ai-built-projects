import { CalendarIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatJalali } from '@/lib/format';
import { cn } from '@/lib/utils';

interface JalaliDatePickerProps {
  /** ISO UTC string, as the API speaks. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Dates after this cannot be picked (e.g. no future movements). */
  maxDate?: Date;
  /** Shows a clear button when a date is set. */
  clearable?: boolean;
  className?: string;
  id?: string;
}

/** Jalali calendar picker. Shows Persian dates; emits ISO UTC (start of the picked local day). */
export function JalaliDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  disabled,
  maxDate,
  clearable = false,
  className,
  id,
}: JalaliDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value) : undefined;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            disabled={disabled}
            className={cn('flex-1 justify-start border-input font-normal', !value && 'text-muted-foreground')}
          >
            <CalendarIcon aria-hidden />
            {value ? formatJalali(value, { withTime: false }) : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            disabled={maxDate ? { after: maxDate } : undefined}
            onSelect={(date) => {
              onChange(date?.toISOString());
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clearable && value && !disabled && (
        <Button variant="ghost" size="icon" aria-label="پاک کردن تاریخ" onClick={() => onChange(undefined)}>
          <XIcon />
        </Button>
      )}
    </div>
  );
}
