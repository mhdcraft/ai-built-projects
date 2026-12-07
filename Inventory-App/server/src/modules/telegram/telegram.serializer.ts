import { telegramStatusSchema, type OtpStatus, type TelegramStatusDto } from '@inv/shared';

export function serializeOtpStatus(state: {
  status: OtpStatus;
  resendAvailableAt?: Date;
  resendsLeft?: number;
  telegramName?: string;
}): TelegramStatusDto {
  return telegramStatusSchema.parse({
    status: state.status,
    resendAvailableAt: state.resendAvailableAt?.toISOString(),
    resendsLeft: state.resendsLeft,
    telegramName: state.telegramName,
  });
}
