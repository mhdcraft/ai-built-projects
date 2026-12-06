import type { CategoryDto } from '@inv/shared';
import { PencilIcon, PlusIcon, TagsIcon, TriangleAlertIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toastError } from '@/features/auth/form-errors';
import { formatJalali, formatNumber } from '@/lib/format';
import { useCategories } from '../api';
import { CategoryModal } from '../components/category-modal';

type ModalState = { category?: CategoryDto } | null;

function CategoryCard({ category, onEdit }: { category: CategoryDto; onEdit: () => void }) {
  return (
    <Card className="relative transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted/40">
      <CardHeader className="flex-row items-start justify-between gap-2">
        <CardTitle className="text-base">
          {/* The link stretches over the whole card; the Edit button sits above it. */}
          <Link
            to={`/products?category=${category._id}`}
            className="outline-none after:absolute after:inset-0"
          >
            {category.title}
          </Link>
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="relative z-10 -me-2 -mt-2 size-8"
          aria-label={`ویرایش ${category.title}`}
          onClick={onEdit}
        >
          <PencilIcon />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="min-h-10 text-muted-foreground">{category.description || '—'}</p>
        <div className="flex items-center justify-between text-muted-foreground">
          <span>{formatNumber(category.productCount)} کالا</span>
          <span>{formatJalali(category.createdAt, { withTime: false })}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function CategoriesPage() {
  const categories = useCategories();
  const [modal, setModal] = useState<ModalState>(null);

  useEffect(() => {
    if (categories.error) toastError(categories.error);
  }, [categories.error]);

  const newButton = (
    <Button onClick={() => setModal({})}>
      <PlusIcon /> دسته‌بندی جدید
    </Button>
  );

  return (
    <>
      <PageHeader title="دسته‌بندی‌ها" description="گروه‌بندی کالاها" actions={newButton} />

      {categories.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      ) : categories.isError ? (
        <EmptyState
          icon={TriangleAlertIcon}
          title="فهرست دسته‌بندی‌ها دریافت نشد"
          action={<Button onClick={() => void categories.refetch()}>تلاش دوباره</Button>}
        />
      ) : categories.data.length === 0 ? (
        <EmptyState icon={TagsIcon} title="هنوز دسته‌بندی‌ای ثبت نشده است" action={newButton} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.data.map((category) => (
            <CategoryCard key={category._id} category={category} onEdit={() => setModal({ category })} />
          ))}
        </div>
      )}

      {modal && <CategoryModal category={modal.category} onClose={() => setModal(null)} />}
    </>
  );
}
