import { MailCheckIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { ResendVerification } from './resend-verification';

/** Shown after any sign-up: the account waits for the email link, then for an Admin. */
export function CheckEmail({ email }: { email: string }) {
  return (
    <div className="space-y-4">
      <EmptyState
        icon={MailCheckIcon}
        title="ایمیل خود را بررسی کنید"
        description="پیوند تأیید برای شما فرستاده شد. پس از تأیید ایمیل، مدیر حساب شما را بررسی می‌کند."
        action={
          <p dir="ltr" className="text-sm font-medium break-all">
            {email}
          </p>
        }
      />
      <ResendVerification email={email} justSent />
      <Button asChild variant="ghost" className="w-full">
        <Link to="/login">بازگشت به صفحه ورود</Link>
      </Button>
    </div>
  );
}
