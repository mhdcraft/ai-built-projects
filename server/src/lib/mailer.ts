import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';
import { isOutboundSuppressed } from './outbound.js';

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    // 465 is TLS from the start; every other port must upgrade with STARTTLS.
    secure: env.SMTP_PORT === 465,
    requireTLS: env.SMTP_PORT !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  return transporter;
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

// The name is typed by whoever signs up, so it must not become markup in someone's inbox.
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);
}

function appLink(path: string, token: string): string {
  return `${env.APP_URL.replace(/\/$/, '')}${path}?token=${encodeURIComponent(token)}`;
}

/** Never throws: a failed send is logged and the person can ask for a new link. */
export async function sendVerificationEmail(input: {
  to: string;
  name: string;
  token: string;
}): Promise<void> {
  if (isOutboundSuppressed()) return;
  const link = appLink('/verify-email', input.token);
  if (env.MAIL_DRY_RUN) {
    logger.info({ to: input.to, link }, 'Mail dry run: verification link');
    return;
  }

  const intro = `سلام ${input.name}،`;
  const body = 'برای تأیید ایمیل خود روی پیوند زیر بزنید. این پیوند ۲۴ ساعت معتبر است و یک بار کار می‌کند.';
  const ignore = 'اگر شما ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.';
  try {
    await getTransporter().sendMail({
      from: env.MAIL_FROM,
      to: input.to,
      subject: 'تأیید ایمیل | مدیریت انبار',
      text: `${intro}\n\n${body}\n${link}\n\n${ignore}`,
      html: `<div dir="rtl" lang="fa" style="font-family:Tahoma,sans-serif;line-height:1.9;text-align:right">
<p>${escapeHtml(intro)}</p>
<p>${body}</p>
<p><a href="${escapeHtml(link)}">تأیید ایمیل</a></p>
<p style="color:#666">${ignore}</p>
</div>`,
    });
  } catch (err) {
    logger.error({ err, to: input.to }, 'Verification email failed');
  }
}
