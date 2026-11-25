import type { UserDto } from '@inv/shared';
import { Badge } from '@/components/ui/badge';
import { TelegramFlow } from './telegram-flow';

/** Which ways this account can log in. Telegram can be linked once and never replaced. */
export function LoginMethods({ user }: { user: UserDto }) {
  return (
    <div className="space-y-4">
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt>ایمیل و رمز عبور</dt>
          <dd>
            <Badge variant={user.hasPassword ? 'secondary' : 'outline'}>
              {user.hasPassword ? 'فعال' : 'بدون رمز عبور'}
            </Badge>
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
            <Badge variant={user.telegramLinked ? 'secondary' : 'outline'}>
              {user.telegramLinked ? 'متصل' : 'متصل نیست'}
            </Badge>
          </dd>
        </div>
      </dl>
      {!user.telegramLinked && (
        <div className="mx-auto max-w-xs">
          <TelegramFlow purpose="link" />
        </div>
      )}
    </div>
  );
}
