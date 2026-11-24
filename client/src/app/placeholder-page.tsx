import { ConstructionIcon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';

interface PlaceholderPageProps {
  title: string;
}

/** Empty route body. Each feature task replaces its pages with real ones. */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState icon={ConstructionIcon} title="این بخش به‌زودی آماده می‌شود" />
    </>
  );
}
