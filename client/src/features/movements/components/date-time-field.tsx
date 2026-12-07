import { toLatinDigits } from '@inv/shared';
import { useState } from 'react';
import { JalaliDatePicker } from '@/components/jalali-date-picker';
import { Input } from '@/components/ui/input';
import { toPersianDigits } from '@/lib/format';

interface DateTimeFieldProps {
  /** ISO UTC; undefined means «now», decided by the server. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

// Marks a half-typed time in the form value, so submitting fails on the field instead of silently
// recording the previous time (or «now»).
const BAD_TIME = 'invalid-time:';

const pad = (n: number) => String(n).padStart(2, '0');

function atTime(day: Date, hours: number, minutes: number): string {
  const date = new Date(day);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

/** Jalali day plus HH:mm in local time. Picking a day keeps the current time of day. */
export function DateTimeField({ value, onChange }: DateTimeFieldProps) {
  // What is being typed; it may not be a complete time yet.
  const [draft, setDraft] = useState<string | null>(null);
  const iso = value?.replace(BAD_TIME, '');
  const date = iso ? new Date(iso) : undefined;
  const shown = draft ?? (date ? toPersianDigits(`${pad(date.getHours())}:${pad(date.getMinutes())}`) : '');

  const pickDay = (day: string | undefined) => {
    setDraft(null);
    if (!day) return onChange(undefined);
    const time = date ?? new Date();
    onChange(atTime(new Date(day), time.getHours(), time.getMinutes()));
  };

  const typeTime = (text: string) => {
    setDraft(text);
    if (text.trim() === '') return onChange(date?.toISOString());
    const match = /^(\d{1,2}):(\d{2})$/.exec(toLatinDigits(text).trim());
    const hours = Number(match?.[1]);
    const minutes = Number(match?.[2]);
    if (match && hours < 24 && minutes < 60) onChange(atTime(date ?? new Date(), hours, minutes));
    else onChange(BAD_TIME + (date ?? new Date()).toISOString());
  };

  return (
    <div className="flex gap-2">
      <JalaliDatePicker
        className="flex-1"
        value={iso}
        onChange={pickDay}
        maxDate={new Date()}
        placeholder="اکنون"
        clearable
      />
      <Input
        dir="ltr"
        className="w-24 text-center"
        aria-label="ساعت"
        placeholder="--:--"
        maxLength={5}
        value={shown}
        onChange={(event) => typeTime(event.target.value)}
        aria-invalid={value?.startsWith(BAD_TIME)}
        // A wrong time stays visible next to its error; a good one is reformatted.
        onBlur={() => !value?.startsWith(BAD_TIME) && setDraft(null)}
      />
    </div>
  );
}
