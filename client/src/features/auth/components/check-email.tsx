import { MailCheckIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { ResendVerification } from './resend-verification';

interface CheckEmailProps {
  email: string;
  /** Telegram sign-up only: a mistyped address is fixed by signing up again. */
  onSignUpAgain?: () => void;
}

/** Shown after any sign-up: the account waits for the email link, then for an Admin. */
export function CheckEmail({ email, onSignUpAgain }: CheckEmailProps) {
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
      {onSignUpAgain && (
        <div className="text-center text-sm text-muted-foreground">
          <p>ایمیل را اشتباه نوشته‌اید؟ دوباره با تلگرام ثبت‌نام کنید.</p>
          <Button type="button" variant="link" onClick={onSignUpAgain}>
            ثبت‌نام دوباره
          </Button>
        </div>
      )}
      <Button asChild variant="ghost" className="w-full">
        <Link to="/login">بازگشت به صفحه ورود</Link>
      </Button>
    </div>
  );
}
