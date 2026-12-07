import { archivedPageQuerySchema } from '@inv/shared';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlState } from '@/lib/url-state';
import { ArchivedProductsTab } from '../components/archived-products-tab';
import { ArchivedSuppliersTab } from '../components/archived-suppliers-tab';

export function ArchivedPage() {
  const [{ tab, ...params }, setParams] = useUrlState(archivedPageQuerySchema);

  return (
    <>
      <PageHeader title="بایگانی" description="کالاها و تأمین‌کنندگان بایگانی‌شده" />

      {/* The search belongs to the products tab, so a switch clears it (and goes back to page 1). */}
      <Tabs
        value={tab}
        onValueChange={(value) => setParams({ tab: value, search: undefined })}
        className="mb-4"
      >
        <TabsList>
          <TabsTrigger value="products">کالاها</TabsTrigger>
          <TabsTrigger value="suppliers">تأمین‌کنندگان</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === 'products' ? (
        <ArchivedProductsTab params={params} setParams={setParams} />
      ) : (
        <ArchivedSuppliersTab params={params} setParams={setParams} />
      )}
    </>
  );
}
