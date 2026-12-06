import { SearchXIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60svh] items-center justify-center">
      <EmptyState
        icon={SearchXIcon}
        title="صفحه پیدا نشد"
        description="آدرس واردشده وجود ندارد."
        action={
          <Button asChild>
            <Link to="/dashboard">بازگشت به داشبورد</Link>
          </Button>
        }
      />
    </div>
  );
}
