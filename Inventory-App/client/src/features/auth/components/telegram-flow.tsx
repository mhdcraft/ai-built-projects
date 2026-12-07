import type { OtpPurpose, TelegramStartDto } from '@inv/shared';
import { SendIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useTelegramStart } from '../api';
import { toastError } from '../form-errors';
import { TelegramAttempt } from './telegram-attempt';

const LABELS: Record<OtpPurpose, string> = {
  login: 'ورود با تلگرام',
  signup: 'ثبت‌نام با تلگرام',
  link: 'اتصال تلگرام',
};

export interface TelegramFlowProps {
  purpose: OtpPurpose;
  /** Called with the new account's email after a Telegram sign-up. */
  onSignedUp?: (email: string) => void;
}

/**
 * Telegram login, sign-up and linking: button → deep link and QR → code → (sign-up) name and email.
 * Nothing is created until the button is pressed, and a page refresh drops the attempt.
 */
export function TelegramFlow({ purpose, onSignedUp }: TelegramFlowProps) {
  const start = useTelegramStart();
  const [attempt, setAttempt] = useState<TelegramStartDto | null>(null);

  if (attempt) {
    return (
      <TelegramAttempt
        key={attempt.requestId}
        purpose={purpose}
        attempt={attempt}
        onSignedUp={onSignedUp}
        onRestart={() => setAttempt(null)}
      />
    );
  }

  const label = LABELS[purpose];
  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-muted-foreground">ربات تلگرام یک کد شش‌رقمی برای شما می‌فرستد.</p>
      <Button
        type="button"
        className="w-full"
        disabled={start.isPending}
        onClick={() => start.mutate({ purpose }, { onSuccess: setAttempt, onError: toastError })}
      >
        <SendIcon className="rtl:-scale-x-100" />
        {start.isPending ? 'در حال آماده‌سازی…' : label}
      </Button>
    </div>
  );
}
