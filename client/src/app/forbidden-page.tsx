import { ShieldAlertIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

export function ForbiddenPage() {
  return (
    <EmptyState
      icon={ShieldAlertIcon}
      title="دسترسی به این بخش را ندارید"
      description="این صفحه فقط برای مدیران در دسترس است."
      action={
        <Button asChild variant="outline">
          <Link to="/dashboard">بازگشت به داشبورد</Link>
        </Button>
      }
    />
  );
}
