import type { ErrorCode, TelegramStartDto, TelegramVerifyInput } from '@inv/shared';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-client';
import { ERROR_MESSAGES_FA } from '@/lib/messages.fa';
import { useTelegramStatus, useTelegramVerify } from '../api';
import { toastError } from '../form-errors';
import { ResendVerification } from './resend-verification';
import { TelegramCodeForm } from './telegram-code-form';
import { TelegramDetailsForm } from './telegram-details-form';
import type { TelegramFlowProps } from './telegram-flow';

/** Answers that end the attempt; they are explained on the page, not as a toast. */
const REFUSAL_CODES: readonly ErrorCode[] = [
  'TELEGRAM_NOT_LINKED',
  'TELEGRAM_ALREADY_LINKED',
  'ACCOUNT_PENDING',
  'ACCOUNT_REJECTED',
  'EMAIL_NOT_VERIFIED',
];

/** Sends the verify call; `showInForm` returns true when the form took the error itself. */
export type SubmitCode = (
  input: Omit<TelegramVerifyInput, 'requestId'>,
  showInForm: (error: unknown) => boolean,
) => void;

interface TelegramAttemptProps extends TelegramFlowProps {
  attempt: TelegramStartDto;
  onRestart: () => void;
}

export function TelegramAttempt({ purpose, attempt, onSignedUp, onRestart }: TelegramAttemptProps) {
  const verify = useTelegramVerify({
    onVerified: purpose === 'link' ? () => toast.success('تلگرام به حساب شما متصل شد') : undefined,
  });
  const [refusal, setRefusal] = useState<ApiError | null>(null);
  /** A sign-up code the server accepted; name and email are asked for next. */
  const [acceptedCode, setAcceptedCode] = useState<string | null>(null);

  // A verify call consumes the request, and a poll right after would report it as expired.
  const status = useTelegramStatus(attempt.requestId, {
    enabled: !refusal && !verify.isPending && !verify.isSuccess,
  });

  // Keyed on the message, so a poll that keeps failing the same way toasts once.
  const pollError = status.error?.message;
  useEffect(() => {
    if (pollError) toast.error(pollError);
  }, [pollError]);

  const submit: SubmitCode = (input, showInForm) => {
    verify.mutate(
      { requestId: attempt.requestId, ...input },
      {
        onSuccess: (user) => {
          if (purpose === 'signup') onSignedUp?.(user.email);
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            if (REFUSAL_CODES.includes(error.code)) {
              setRefusal(error);
              return;
            }
            // The right code on its own is answered with the fields still missing.
            if (!input.name && (error.fields?.['name'] || error.fields?.['email'])) {
              setAcceptedCode(input.code);
              return;
            }
          }
          if (!showInForm(error)) toastError(error);
        },
      },
    );
  };

  const restart = (
    <Button type="button" variant="ghost" className="w-full" onClick={onRestart}>
      شروع دوباره
    </Button>
  );

  if (refusal) {
    return (
      <div className="space-y-4">
        <Alert>{refusal.message}</Alert>
        {refusal.code === 'TELEGRAM_NOT_LINKED' && (
          <Button asChild className="w-full">
            <Link to="/signup">ثبت‌نام</Link>
          </Button>
        )}
        {refusal.code === 'TELEGRAM_ALREADY_LINKED' && purpose === 'signup' && (
          <Button asChild className="w-full">
            <Link to="/login">ورود</Link>
          </Button>
        )}
        {refusal.code === 'EMAIL_NOT_VERIFIED' && <ResendVerification />}
        {restart}
      </div>
    );
  }

  const state = status.data?.status;
  if (state === 'expired' || state === 'locked') {
    return (
      <div className="space-y-4">
        <Alert>{state === 'locked' ? ERROR_MESSAGES_FA.OTP_LOCKED : 'مهلت این درخواست تمام شده است'}</Alert>
        {restart}
      </div>
    );
  }

  if (acceptedCode !== null) {
    return (
      <div className="space-y-4">
        <TelegramDetailsForm
          code={acceptedCode}
          telegramName={status.data?.telegramName}
          pending={verify.isPending}
          onSubmit={submit}
        />
        {restart}
      </div>
    );
  }

  const link = (
    <a href={attempt.deepLink} target="_blank" rel="noopener noreferrer">
      باز کردن ربات تلگرام
    </a>
  );

  if (state === 'code_sent') {
    return (
      <div className="space-y-4">
        <TelegramCodeForm
          requestId={attempt.requestId}
          resendAvailableAt={status.data?.resendAvailableAt}
          resendsLeft={status.data?.resendsLeft}
          pending={verify.isPending}
          onSubmit={submit}
        />
        <Button asChild variant="link" className="w-full">
          {link}
        </Button>
        {restart}
      </div>
    );
  }

  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-muted-foreground">
        ربات را باز کنید یا کد QR را با گوشی اسکن کنید و دکمه Start را بزنید. کد تأیید در همان گفت‌وگو فرستاده
        می‌شود.
      </p>
      <Button asChild className="w-full">
        {link}
      </Button>
      <QRCodeSVG
        value={attempt.deepLink}
        size={192}
        marginSize={2}
        title="کد QR ربات تلگرام"
        className="mx-auto rounded-md"
      />
      {status.isPending ? (
        <Skeleton className="mx-auto h-5 w-40" />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          منتظر تلگرام…
        </p>
      )}
      {restart}
    </div>
  );
}

function Alert({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    >
      {children}
    </p>
  );
}
