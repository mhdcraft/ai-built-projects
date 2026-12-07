import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: ReactNode;
  /** A second line under the value. */
  hint?: ReactNode;
  /** Makes the whole card a link. */
  to?: string;
}

export function StatCard({ title, value, hint, to }: StatCardProps) {
  const card = (
    <Card className={cn('h-full gap-0 py-4', to && 'transition-colors hover:bg-muted/50')}>
      <CardContent className="space-y-2 px-4">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="text-xl font-bold wrap-break-word md:text-2xl">{value}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
  return to ? (
    <Link to={to} className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50">
      {card}
    </Link>
  ) : (
    card
  );
}
