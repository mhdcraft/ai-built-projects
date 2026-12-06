import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Same palette as StatusBadge, so "good / needs attention" reads the same everywhere.
const TONE_CLASSES = {
  success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  neutral: 'bg-muted text-muted-foreground',
} as const;

export type BadgeTone = keyof typeof TONE_CLASSES;

/** A badge coloured by meaning. The text always says it too: never colour alone. */
export function ToneBadge({ tone, className, ...props }: { tone: BadgeTone } & ComponentProps<typeof Badge>) {
  return (
    <Badge variant="outline" className={cn('border-transparent', TONE_CLASSES[tone], className)} {...props} />
  );
}
