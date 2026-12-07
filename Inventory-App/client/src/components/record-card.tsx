import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface RecordField {
  label: ReactNode;
  value: ReactNode;
  /** Long values (an email, a note) take the whole row. */
  wide?: boolean;
}

interface RecordCardProps extends Omit<ComponentProps<'li'>, 'title'> {
  media?: ReactNode;
  title: ReactNode;
  badge?: ReactNode;
  fields: (RecordField & { key: string })[];
  footer?: ReactNode;
  /** Overrides the two equal columns of the label and value list. */
  fieldsClassName?: string;
}

/** One row of a list as a card, for screens too narrow for a table. */
export function RecordCard({
  media,
  title,
  badge,
  fields,
  footer,
  fieldsClassName,
  className,
  ...props
}: RecordCardProps) {
  return (
    <li className={cn('space-y-3 rounded-lg border bg-card p-3 text-sm', className)} {...props}>
      <div className="flex items-center gap-3">
        {media}
        <div className="min-w-0 flex-1 font-bold break-words">{title}</div>
        {badge}
      </div>
      <dl className={cn('grid grid-cols-2 gap-x-3 gap-y-2', fieldsClassName)}>
        {fields.map(({ key, label, value, wide }) => (
          <div key={key} className={cn('min-w-0', wide && 'col-span-full')}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            {/* There is no hover on a phone, so nothing a table truncates may stay truncated. */}
            <dd className="mt-0.5 break-words [&_.truncate]:max-w-none [&_.truncate]:whitespace-normal">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {footer && <div className="flex flex-wrap items-center gap-2 border-t pt-2">{footer}</div>}
    </li>
  );
}
