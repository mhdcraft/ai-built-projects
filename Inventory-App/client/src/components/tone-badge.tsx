import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// The one place a meaning gets its colour: every badge in the app reads from here.
const TONE_CLASSES = {
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-info/10 text-info',
  adjust: 'bg-adjust/10 text-adjust',
  neutral: 'bg-muted text-muted-foreground',
} as const;

export type BadgeTone = keyof typeof TONE_CLASSES;

type ToneBadgeProps = { tone: BadgeTone; icon?: LucideIcon } & ComponentProps<typeof Badge>;

/** A badge coloured by meaning. The text always says it too: never colour alone. */
export function ToneBadge({ tone, icon: Icon, className, children, ...props }: ToneBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn('rounded-sm border-transparent font-semibold', TONE_CLASSES[tone], className)}
      {...props}
    >
      {Icon && <Icon aria-hidden />}
      {children}
    </Badge>
  );
}
