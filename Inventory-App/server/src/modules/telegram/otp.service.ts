import type { OtpPurpose, TelegramStartInput, TelegramVerifyInput } from '@inv/shared';
import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../errors/app-error.js';
import { randomCode, randomToken, sha256 } from '../../lib/crypto.js';
import { sendMessage } from '../../lib/telegram.js';
import { assertActive } from '../auth/auth.service.js';
import { issueVerification } from '../auth/email-verification.service.js';
import type { UserDoc } from '../users/user.model.js';
import {
  createUser,
  findUserByEmail,
  findUserByTelegramId,
  isReplaceableSignup,
  linkTelegram,
  replaceSignup,
  updateTelegramProfile,
} from '../users/user.service.js';
import { OtpRequest, type OtpRequestDoc } from './otp-request.model.js';

const MINUTE_MS = 60 * 1000;
const REQUEST_TTL_MS = 5 * MINUTE_MS;
const MAX_LIFE_MS = 10 * MINUTE_MS;
const CODE_TTL_MS = 2 * MINUTE_MS;
const RESEND_COOLDOWN_MS = MINUTE_MS;
const SIGNUP_DETAILS_TTL_MS = 10 * MINUTE_MS;
export const MAX_ATTEMPTS = 5;
export const MAX_RESENDS = 5;
// The first code is a send but not a resend.
const MAX_SENDS = MAX_RESENDS + 1;

const PURPOSE_TEXT: Record<OtpPurpose, string> = {
  login: 'ورود به',
  signup: 'ثبت‌نام در',
  link: 'اتصال تلگرام به',
};

const REPLIES = {
  invalidLink: 'این پیوند معتبر نیست یا منقضی شده است. از سایت دوباره شروع کنید.',
  otherAccount: 'این پیوند قبلاً با حساب تلگرام دیگری استفاده شده است.',
  locked: 'تعداد تلاش‌ها بیش از حد مجاز بود. از سایت دوباره شروع کنید.',
  verified: 'کد شما پیش‌تر تأیید شده است. ادامه کار را در سایت انجام دهید.',
  noResends: 'کد تازه دیگری فرستاده نمی‌شود. آخرین کد را در سایت وارد کنید یا از سایت دوباره شروع کنید.',
  tooSoon: 'کد قبلی همین حالا فرستاده شد. برای دریافت کد تازه یک دقیقه صبر کنید.',
} as const;

export interface TelegramSender {
  telegramUserId: string;
  chatId: string;
  name: string;
  username?: string;
}

const isGone = (request: OtpRequestDoc | null): request is null =>
  !request || request.consumedAt != null || request.expiresAt.getTime() <= Date.now();

const noResends = () => new AppError('RATE_LIMITED', { message: 'تعداد دفعات ارسال دوباره کد تمام شده است' });

const alreadyLinked = () =>
  new AppError('TELEGRAM_ALREADY_LINKED', { message: 'حساب شما از قبل به تلگرام متصل است' });

/** `user` is the logged-in user of a `link` request; the other purposes have none. */
export async function startRequest({ purpose }: TelegramStartInput, user?: UserDoc) {
  if (purpose === 'link') {
    if (!user) throw new AppError('UNAUTHORIZED');
    if (user.telegramUserId) throw alreadyLinked();
  }
  const token = randomToken();
  const request = await OtpRequest.create({
    // The id is the browser's only handle on public routes, and a default ObjectId is guessable
    // from a neighbouring one.
    _id: new Types.ObjectId(randomBytes(12)),
    purpose,
    ...(purpose === 'link' && { user: user?._id }),
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + REQUEST_TTL_MS),
  });
  return {
    requestId: request._id.toString(),
    deepLink: `https://t.me/${env.TELEGRAM_BOT_USERNAME}?start=${token}`,
  };
}

/**
 * Puts a fresh code on the request and sends it, in one conditional update so parallel calls cannot
 * send twice or let a second Telegram account take the request over. Null when it is not allowed.
 */
async function sendCode(requestId: Types.ObjectId, sender?: TelegramSender): Promise<OtpRequestDoc | null> {
  const code = randomCode();
  const now = Date.now();
  const codeExpiresAt = new Date(now + CODE_TTL_MS);
  const request = await OtpRequest.findOneAndUpdate(
    {
      _id: requestId,
      // `null` also matches a request nobody has opened yet.
      ...(sender && { telegramUserId: { $in: [null, sender.telegramUserId] } }),
      consumedAt: null,
      codeVerifiedAt: null,
      attempts: { $lt: MAX_ATTEMPTS },
      sends: { $lt: MAX_SENDS },
      expiresAt: { $gt: new Date(now) },
      // Every code gets its full life, and the request never outlives the cap to give it one.
      createdAt: { $gte: new Date(now - (MAX_LIFE_MS - CODE_TTL_MS)) },
      $or: [{ resendAvailableAt: null }, { resendAvailableAt: { $lte: new Date(now) } }],
    },
    {
      $set: {
        codeHash: sha256(code),
        codeExpiresAt,
        resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS),
        ...(sender && {
          telegramUserId: sender.telegramUserId,
          telegramChatId: sender.chatId,
          telegramName: sender.name,
          telegramUsername: sender.username,
        }),
      },
      $max: { expiresAt: codeExpiresAt },
      $inc: { sends: 1 },
    },
    { new: true },
  );
  if (request?.telegramChatId) {
    const digits = code.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.charAt(Number(d)));
    // Not awaited: a slow Telegram must not delay the web request.
    void sendMessage(
      request.telegramChatId,
      `کد ${PURPOSE_TEXT[request.purpose]} «مدیریت انبار»: ${digits}\n\nاین کد تا ۲ دقیقه معتبر است. آن را به هیچ‌کس ندهید.`,
    );
  }
  return request;
}

/** The bot received `/start <token>`. Every refusal is answered in the chat. */
export async function openRequest(token: string, sender: TelegramSender): Promise<void> {
  const request = await OtpRequest.findOne({ tokenHash: sha256(token) });
  if (!isGone(request) && (await sendCode(request._id, sender))) return;

  // Read again: another /start may have claimed the request in the meantime.
  const current = await OtpRequest.findOne({ tokenHash: sha256(token) });
  let reply: string = REPLIES.invalidLink;
  if (!isGone(current)) {
    if (current.telegramUserId && current.telegramUserId !== sender.telegramUserId) {
      reply = REPLIES.otherAccount;
    } else if (current.attempts >= MAX_ATTEMPTS) reply = REPLIES.locked;
    else if (current.codeVerifiedAt) reply = REPLIES.verified;
    else if (current.sends >= MAX_SENDS) reply = REPLIES.noResends;
    else if (current.resendAvailableAt && current.resendAvailableAt.getTime() > Date.now()) {
      reply = REPLIES.tooSoon;
    }
  }
  await sendMessage(sender.chatId, reply);
}

/** The request as the polling page sees it; a missing, used or expired one all read as expired. */
export async function getStatus(requestId: string) {
  const request = await OtpRequest.findById(requestId);
  if (isGone(request)) return { status: 'expired' as const };
  if (request.attempts >= MAX_ATTEMPTS) return { status: 'locked' as const };
  if (!request.codeHash) return { status: 'waiting' as const };
  return {
    status: 'code_sent' as const,
    resendAvailableAt: request.resendAvailableAt ?? undefined,
    resendsLeft: Math.max(0, MAX_SENDS - request.sends),
    // Only sign-up needs the name; this route is public.
    telegramName: request.purpose === 'signup' ? (request.telegramName ?? undefined) : undefined,
  };
}

export async function resendCode(requestId: string) {
  const request = await OtpRequest.findById(requestId);
  if (isGone(request)) throw new AppError('OTP_EXPIRED');
  if (request.attempts >= MAX_ATTEMPTS) throw new AppError('OTP_LOCKED');
  if (!request.codeHash || request.codeVerifiedAt) throw new AppError('VALIDATION_ERROR');
  if (request.sends >= MAX_SENDS) throw noResends();
  if (request.resendAvailableAt && request.resendAvailableAt.getTime() > Date.now()) {
    throw new AppError('RATE_LIMITED');
  }
  if (!(await sendCode(request._id))) {
    // A parallel call just sent a code (maybe the last one allowed), or the request is too old.
    const current = await OtpRequest.findById(requestId);
    if (current && current.sends >= MAX_SENDS) throw noResends();
    if (current?.resendAvailableAt && current.resendAvailableAt.getTime() > Date.now()) {
      throw new AppError('RATE_LIMITED');
    }
    throw new AppError('OTP_EXPIRED', {
      message: 'برای این درخواست کد تازه‌ای فرستاده نمی‌شود؛ از ابتدا شروع کنید',
    });
  }
  return getStatus(requestId);
}

/**
 * Compares the code and counts a wrong try in one atomic update, so parallel guesses can never get
 * more than the allowed number of tries.
 */
async function checkCode(requestId: string, code: string): Promise<OtpRequestDoc> {
  const found = await OtpRequest.findById(requestId);
  if (isGone(found)) throw new AppError('OTP_EXPIRED');
  if (found.attempts >= MAX_ATTEMPTS) throw new AppError('OTP_LOCKED');
  if (!found.codeHash) throw new AppError('OTP_INVALID');
  // A sign-up whose code was already accepted is only waiting for name and email.
  if (!found.codeVerifiedAt && (found.codeExpiresAt?.getTime() ?? 0) <= Date.now()) {
    throw new AppError('OTP_EXPIRED');
  }

  const hash = sha256(code);
  const request = await OtpRequest.findOneAndUpdate(
    { _id: found._id, consumedAt: null, attempts: { $lt: MAX_ATTEMPTS } },
    [
      {
        $set: {
          attempts: { $cond: [{ $eq: ['$codeHash', hash] }, '$attempts', { $add: ['$attempts', 1] }] },
        },
      },
    ],
    { new: true },
  );
  // Used up or locked by a parallel request since the read above.
  if (!request) throw new AppError('OTP_LOCKED');
  if (request.codeHash !== hash) {
    throw new AppError(request.attempts >= MAX_ATTEMPTS ? 'OTP_LOCKED' : 'OTP_INVALID');
  }
  return request;
}

/** Single use: only one caller gets to consume a request. */
async function consume(request: OtpRequestDoc, user?: UserDoc): Promise<void> {
  const result = await OtpRequest.updateOne(
    { _id: request._id, consumedAt: null },
    { $set: { consumedAt: new Date(), ...(user && { user: user._id }) } },
  );
  if (result.modifiedCount === 0) throw new AppError('OTP_EXPIRED');
}

async function logIn(request: OtpRequestDoc, telegramUserId: string): Promise<UserDoc> {
  // Consumed first: whatever the account turns out to be, this code is spent.
  await consume(request);
  const user = await findUserByTelegramId(telegramUserId);
  if (!user) throw new AppError('TELEGRAM_NOT_LINKED');
  await OtpRequest.updateOne({ _id: request._id }, { $set: { user: user._id } });
  assertActive(user);
  await updateTelegramProfile(user, {
    chatId: request.telegramChatId ?? telegramUserId,
    username: request.telegramUsername ?? undefined,
  });
  return user;
}

async function signUp(
  request: OtpRequestDoc,
  telegramUserId: string,
  { name, email }: TelegramVerifyInput,
): Promise<UserDoc> {
  const owner = await findUserByTelegramId(telegramUserId);
  if (owner && !isReplaceableSignup(owner)) throw new AppError('TELEGRAM_ALREADY_LINKED');

  // Matches only the first time, so repeating the step cannot keep the request alive.
  await OtpRequest.updateOne(
    { _id: request._id, codeVerifiedAt: null },
    { $set: { codeVerifiedAt: new Date(), expiresAt: new Date(Date.now() + SIGNUP_DETAILS_TTL_MS) } },
  );

  if (!name || !email) {
    throw new AppError('VALIDATION_ERROR', {
      fields: {
        ...(!name && { name: 'نام را وارد کنید' }),
        ...(!email && { email: 'ایمیل را وارد کنید' }),
      },
    });
  }
  // Checked before consuming, so a taken address can be corrected without a new code.
  const emailOwner = await findUserByEmail(email);
  if (emailOwner && !emailOwner._id.equals(owner?._id)) {
    throw new AppError('DUPLICATE_EMAIL', { fields: { email: new AppError('DUPLICATE_EMAIL').message } });
  }

  await consume(request);
  const chatId = request.telegramChatId ?? telegramUserId;
  const username = request.telegramUsername ?? undefined;
  let user: UserDoc | null;
  try {
    user = owner
      ? await replaceSignup(owner._id, { name, email, chatId, username })
      : await createUser({ name, email, telegram: { userId: telegramUserId, chatId, username } });
    if (!user) throw new AppError('TELEGRAM_ALREADY_LINKED');
  } catch (err) {
    await OtpRequest.updateOne({ _id: request._id }, { $unset: { consumedAt: 1 } });
    throw err;
  }
  await issueVerification(user);
  return user;
}

async function link(request: OtpRequestDoc, telegramUserId: string, user: UserDoc): Promise<UserDoc> {
  if (user.telegramUserId) throw alreadyLinked();
  if (await findUserByTelegramId(telegramUserId)) throw new AppError('TELEGRAM_ALREADY_LINKED');
  await consume(request);
  const linked = await linkTelegram(user._id, {
    userId: telegramUserId,
    chatId: request.telegramChatId ?? telegramUserId,
    username: request.telegramUsername ?? undefined,
  });
  if (!linked) throw alreadyLinked();
  return linked;
}

/**
 * The purpose comes from the stored request, never from the caller. `authenticate` is only called
 * for `link`, the one purpose that needs a session.
 */
export async function verifyRequest(input: TelegramVerifyInput, authenticate: () => Promise<UserDoc>) {
  // Before the code is checked, so nobody but the user who started a link can spend its attempts.
  const stored = await OtpRequest.findById(input.requestId);
  let linking: UserDoc | undefined;
  if (stored?.purpose === 'link') {
    linking = await authenticate();
    if (!stored.user?.equals(linking._id)) throw new AppError('FORBIDDEN');
  }

  const request = await checkCode(input.requestId, input.code);
  const { purpose, telegramUserId } = request;
  if (!telegramUserId) throw new AppError('VALIDATION_ERROR');
  if (purpose === 'link') {
    if (!linking) throw new AppError('UNAUTHORIZED');
    return { purpose, user: await link(request, telegramUserId, linking) };
  }
  if (purpose === 'login') return { purpose, user: await logIn(request, telegramUserId) };
  return { purpose, user: await signUp(request, telegramUserId, input) };
}
