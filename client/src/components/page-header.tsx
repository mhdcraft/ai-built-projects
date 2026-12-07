import { useEffect, type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Buttons on the end side (left in RTL). */
  actions?: ReactNode;
}

const APP_NAME = 'مدیریت موجودی';

/** The title sits on the tab of an index card, standing on the rule that runs across the page. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${title} | ${APP_NAME}`;
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b">
        <h1 className="-mb-px rounded-t-lg border border-b-[3px] border-b-primary bg-card px-5 py-1.5 text-xl font-extrabold">
          {title}
        </h1>
        {actions && <div className="flex flex-wrap items-center gap-2 pb-2">{actions}</div>}
      </div>
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}
