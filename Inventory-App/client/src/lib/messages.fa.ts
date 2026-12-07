import type { ErrorCode } from '@inv/shared';

/** Fallback Persian messages when an error response carries none (or the request never reached the API). */
export const ERROR_MESSAGES_FA: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'اطلاعات واردشده معتبر نیست',
  INVALID_IMAGE: 'تصویر باید jpg، png یا webp و حداکثر ۲ مگابایت باشد',
  OTP_INVALID: 'کد واردشده درست نیست',
  RESET_TOKEN_INVALID: 'لینک بازیابی رمز عبور نامعتبر یا منقضی شده است',
  VERIFY_TOKEN_INVALID: 'لینک تأیید ایمیل نامعتبر یا منقضی شده است',
  UNAUTHORIZED: 'لطفاً دوباره وارد شوید',
  FORBIDDEN: 'دسترسی به این بخش را ندارید',
  ACCOUNT_PENDING: 'حساب شما در انتظار تأیید مدیر است',
  ACCOUNT_REJECTED: 'حساب شما غیرفعال است',
  EMAIL_NOT_VERIFIED: 'ابتدا ایمیل خود را تأیید کنید',
  NOT_FOUND: 'مورد درخواستی پیدا نشد',
  TELEGRAM_NOT_LINKED: 'هیچ حسابی به این تلگرام متصل نیست',
  DUPLICATE_TITLE: 'این عنوان قبلاً ثبت شده است',
  DUPLICATE_SKU: 'این کد کالا قبلاً ثبت شده است',
  DUPLICATE_NAME: 'این نام قبلاً ثبت شده است',
  DUPLICATE_EMAIL: 'این ایمیل قبلاً ثبت شده است',
  TELEGRAM_ALREADY_LINKED: 'این حساب تلگرام به کاربر دیگری متصل است',
  PASSWORD_REQUIRED: 'برای حذف اتصال تلگرام ابتدا باید رمز عبور بسازید',
  INSUFFICIENT_STOCK: 'موجودی کافی نیست',
  PRODUCT_ARCHIVED: 'این کالا بایگانی شده است',
  SUPPLIER_ARCHIVED: 'این تأمین‌کننده بایگانی شده است',
  UNIT_LOCKED: 'واحد کالایی که گردش موجودی دارد قابل تغییر نیست',
  OTP_EXPIRED: 'کد منقضی شده است؛ دوباره درخواست دهید',
  OTP_LOCKED: 'تعداد تلاش‌ها بیش از حد مجاز است؛ از ابتدا شروع کنید',
  RATE_LIMITED: 'درخواست‌ها بیش از حد مجاز است؛ کمی بعد دوباره امتحان کنید',
  INTERNAL_ERROR: 'خطای غیرمنتظره‌ای رخ داد؛ دوباره تلاش کنید',
};

export const NETWORK_ERROR_MESSAGE_FA = 'ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید';
