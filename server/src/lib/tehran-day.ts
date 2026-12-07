import { BUSINESS_TIME_ZONE } from '@inv/shared';

// Iran gave up daylight saving in 2022, so a Tehran day always starts at the same offset.
const TEHRAN_OFFSET = '+03:30';
const DAY_MS = 24 * 60 * 60 * 1000;

// en-CA writes dates as YYYY-MM-DD.
const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export interface TehranRange {
  /** Start of the previous range; it ends where this one starts. */
  previousStart: Date;
  start: Date;
  end: Date;
  /** Every day of the range as `YYYY-MM-DD`, oldest first, today last. */
  dates: string[];
}

/** The last `days` Tehran calendar days, today so far included, and the `days` full days before. */
export function tehranRange(days: number, now: Date = new Date()): TehranRange {
  const today = new Date(`${dateFormat.format(now)}T00:00:00${TEHRAN_OFFSET}`).getTime();
  const start = today - (days - 1) * DAY_MS;
  return {
    previousStart: new Date(start - days * DAY_MS),
    start: new Date(start),
    end: now,
    dates: Array.from({ length: days }, (_, i) => dateFormat.format(new Date(start + i * DAY_MS))),
  };
}
