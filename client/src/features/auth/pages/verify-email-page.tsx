import { emailTokenSchema } from '@inv/shared';
import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-client';
import { ERROR_MESSAGES_FA } from '@/lib/messages.fa';
import { useVerifyEmail } from '../api';
import { ResendVerification } from '../components/resend-verification';

function BackToLogin() {
  return (
    <Button asChild variant="ghost" className="w-full">
      <Link to="/login">رفتن به صفحه ورود</Link>
    </Button>
  );
}

function InvalidLink() {
  return (
    <div className="space-y-4">
      <EmptyState
        icon={CircleAlertIcon}
        title={ERROR_MESSAGES_FA.VERIFY_TOKEN_INVALID}
        description="ایمیل خود را وارد کنید تا پیوند تازه‌ای فرستاده شود. اگر قبلاً تأیید کرده‌اید، نیازی به کاری نیست."
      />
      <ResendVerification />
      <BackToLogin />
    </div>
  );
}

function Verify({ token }: { token: string }) {
  const verify = useVerifyEmail(token);

  if (verify.isPending) {
    return (
      <div className="space-y-4" role="status" aria-label="در حال تأیید ایمیل">
        <Skeleton className="mx-auto size-12 rounded-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }

  if (verify.isError) {
    const { error } = verify;
    if (error instanceof ApiError && ['VERIFY_TOKEN_INVALID', 'VALIDATION_ERROR'].includes(error.code)) {
      return <InvalidLink />;
    }
    // Network or rate-limit trouble: the link may still be good, so offer another try.
    return (
      <div className="space-y-4">
        <EmptyState
          icon={CircleAlertIcon}
          title={error.message}
          action={<Button onClick={() => void verify.refetch()}>تلاش دوباره</Button>}
        />
        <BackToLogin />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <EmptyState
        icon={CircleCheckIcon}
        title="ایمیل شما تأیید شد"
        description="مدیر به‌زودی حساب شما را بررسی می‌کند."
      />
      <BackToLogin />
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const parsed = emailTokenSchema.safeParse({ token: searchParams.get('token') });
  return parsed.success ? <Verify key={parsed.data.token} token={parsed.data.token} /> : <InvalidLink />;
}
