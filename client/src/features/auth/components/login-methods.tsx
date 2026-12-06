import type { UserDto } from '@inv/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { useTelegramUnlink } from '../api';
import { toastError } from '../form-errors';
import { EmailVerifiedBadge } from './email-verified-badge';
import { TelegramFlow } from './telegram-flow';

/** Which ways this account can log in. Telegram can be unlinked (once a password exists) and relinked. */
export function LoginMethods({ user }: { user: UserDto }) {
  const unlink = useTelegramUnlink();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);

  const onUnlinkClick = () => {
    // Without a password this would lock them out; say so instead of asking to confirm.
    if (user.hasPassword) setConfirmOpen(true);
    else setNeedsPassword(true);
  };

  const onConfirm = () =>
    unlink.mutate(undefined, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success('اتصال تلگرام حذف شد');
      },
      onError: (error) => {
        setConfirmOpen(false);
        if (error instanceof ApiError && error.code === 'PASSWORD_REQUIRED') setNeedsPassword(true);
        else toastError(error);
      },
    });

  return (
    <div className="space-y-4">
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt>ایمیل و رمز عبور</dt>
          <dd className="flex items-center gap-2">
            <EmailVerifiedBadge verified={user.emailVerified} />
            <ToneBadge tone={user.hasPassword ? 'success' : 'warning'}>
              {user.hasPassword ? 'فعال' : 'بدون رمز عبور'}
            </ToneBadge>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt>تلگرام</dt>
          <dd className="flex items-center gap-2">
            {user.telegramUsername && (
              <span dir="ltr" className="text-muted-foreground">
                @{user.telegramUsername}
              </span>
            )}
            <ToneBadge tone={user.telegramLinked ? 'success' : 'neutral'}>
              {user.telegramLinked ? 'متصل' : 'متصل نیست'}
            </ToneBadge>
          </dd>
        </div>
      </dl>
      {user.telegramLinked && (
        <div className="space-y-3">
          <Button type="button" variant="outline" size="sm" onClick={onUnlinkClick}>
            حذف اتصال تلگرام
          </Button>
          {needsPassword && (
            <p className="text-sm text-muted-foreground">
              برای حذف اتصال تلگرام ابتدا باید رمز عبور بسازید.{' '}
              <Link
                className="text-primary underline"
                to={`/forgot-password?email=${encodeURIComponent(user.email)}`}
              >
                ساختن رمز عبور
              </Link>
            </p>
          )}
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="حذف اتصال تلگرام"
            description="با حذف اتصال، دیگر نمی‌توانید با تلگرام وارد شوید. بعداً می‌توانید همین حساب یا حساب تلگرام دیگری را متصل کنید."
            confirmLabel="حذف اتصال"
            destructive
            pending={unlink.isPending}
            onConfirm={onConfirm}
          />
        </div>
      )}
      {!user.telegramLinked && (
        <div className="mx-auto max-w-xs">
          <TelegramFlow purpose="link" />
        </div>
      )}
    </div>
  );
}
