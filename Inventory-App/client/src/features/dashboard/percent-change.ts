import type { PeriodValue } from '@inv/shared';

/** Whole percent against the previous value; null when there is nothing to compare with. */
export function percentChange({ current, previous }: PeriodValue): number | null {
  if (previous === 0) return null;
  // Divided by the size of the previous value, so a loss turning into a profit reads as a rise.
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}
