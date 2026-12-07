import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: ReactNode;
  /** A second line under the value. */
  hint?: ReactNode;
}

/** One figure in a strip of figures; the strip draws the frame. */
export function StatCard({ title, value, hint }: StatCardProps) {
  return (
    <div className="space-y-1 p-4">
      <p className="text-sm text-muted-foreground">{title}</p>
      <div className="text-2xl">{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
