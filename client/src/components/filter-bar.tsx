import { FilterXIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface FilterBarProps {
  children: ReactNode;
  /** Given while any filter is on: shows «clear» without waiting for an empty result. */
  onClear?: () => void;
}

export function FilterBar({ children, onClear }: FilterBarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
      {children}
      {onClear && (
        <Button variant="ghost" size="sm" className="ms-auto" onClick={onClear}>
          <FilterXIcon aria-hidden /> حذف فیلترها
        </Button>
      )}
    </div>
  );
}
