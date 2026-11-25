// Sub-PRD 01 (auth) and 07 (password reset).
import { z } from 'zod';
import { OTP_PURPOSES, OTP_STATUSES } from '../enums.js';
import { email, isoDate, objectId, requiredText, toLatinDigits } from './common.js';

export const PASSWORD_MIN = 8;

export const password = z
  .string({ error: 'رمز عبور را وارد کنید' })
  .min(PASSWORD_MIN, `رمز عبور باید حداقل ${PASSWORD_MIN.toLocaleString('fa-IR')} کارکتر باشد`)
  .max(128, 'رمز عبور بیش از حد طولانی است');

export const personName = requiredText(2, 100);

/** 6-digit OTP code; Persian digits accepted. */
export const otpCode = z.preprocess(
  (v) => (typeof v === 'string' ? toLatinDigits(v).trim() : v),
  z.string({ error: 'کد را وارد کنید' }).regex(/^\d{6}$/, 'کد باید ۶ رقم باشد'),
);

/** One-time token from an email link (verification or password reset). */
export const emailLinkToken = z.string().trim().min(16, 'لینک نامعتبر است').max(256, 'لینک نامعتبر است');

// --- Email + password ------------------------------------------------------

/** POST /auth/signup. The client adds a `confirmPassword` field with `.extend()` for the form only. */
export const signupSchema = z.object({
  name: personName,
  email,
  password,
});
export type SignupInput = z.infer<typeof signupSchema>;

/** POST /auth/login. Any non-empty password: length rules are for setting a password, not for checking one. */
export const loginSchema = z.object({
  email,
  password: z.string({ error: 'رمز عبور را وارد کنید' }).min(1, 'رمز عبور را وارد کنید'),
});
export type LoginInput = z.infer<typeof loginSchema>;

// --- Email verification ----------------------------------------------------

/** POST /auth/email/verify */
export const emailTokenSchema = z.object({ token: emailLinkToken });
export type EmailTokenInput = z.infer<typeof emailTokenSchema>;

/** POST /auth/email/resend. Always answered with the same neutral response. */
export const emailResendSchema = z.object({ email });
export type EmailResendInput = z.infer<typeof emailResendSchema>;

// --- Telegram OTP ----------------------------------------------------------

/** POST /auth/telegram/start */
export const telegramStartSchema = z.object({ purpose: z.enum(OTP_PURPOSES) });
export type TelegramStartInput = z.infer<typeof telegramStartSchema>;

export const telegramStartDto = z.object({
  requestId: objectId,
  /** `https://t.me/<bot>?start=<token>`; the client draws the QR code from it. */
  deepLink: z.url(),
});
export type TelegramStartDto = z.infer<typeof telegramStartDto>;

/** `:requestId` route params for polling and resend. */
export const telegramRequestParams = z.object({ requestId: objectId });

/** GET /auth/telegram/:requestId (polled every 2 s) and the body of POST …/resend. */
export const telegramStatusSchema = z.object({
  status: z.enum(OTP_STATUSES),
  /** When the code can be sent again; present once a code was sent. */
  resendAvailableAt: isoDate.optional(),
  /** Resends still allowed on this request; present once a code was sent. */
  resendsLeft: z.number().int().min(0).optional(),
  /** Name from the Telegram profile, used to prefill the sign-up form. */
  telegramName: z.string().optional(),
});
export type TelegramStatusDto = z.infer<typeof telegramStatusSchema>;

/**
 * POST /auth/telegram/verify. `name` and `email` are required for `signup` requests; the server
 * knows the purpose from the request and answers `VALIDATION_ERROR` with field errors if they are missing.
 */
export const telegramVerifySchema = z.object({
  requestId: objectId,
  code: otpCode,
  name: personName.optional(),
  email: email.optional(),
});
export type TelegramVerifyInput = z.infer<typeof telegramVerifySchema>;

/** Sign-up variant for the client form, where name and email are required. */
export const telegramSignupVerifySchema = telegramVerifySchema.extend({
  name: personName,
  email,
});

// --- Password reset (sub-PRD 07) -------------------------------------------

/** POST /auth/password/forgot. Always answered with the same neutral response. */
export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/** POST /auth/password/reset. The client adds `confirmPassword` for the form only. */
export const resetPasswordSchema = z.object({
  token: emailLinkToken,
  newPassword: password,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** Neutral answer for resend-verification and forgot-password, so emails can't be probed. */
export const neutralMessageDto = z.object({ message: z.string() });
