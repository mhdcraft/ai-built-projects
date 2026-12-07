import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';
import { isOutboundSuppressed } from './outbound.js';

/** Where MAIL_DRIVER=console saves emails. Gitignored: the files hold live links. */
const SENT_EMAILS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../sent-emails');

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

/** An email with one thing to do: open its link. */
interface LinkEmail {
  kind: 'verify' | 'reset';
  to: string;
  name: string;
  subject: string;
  body: string;
  button: string;
  link: string;
  ignore: string;
}

function renderHtml({ name, body, button, link, ignore }: LinkEmail): string {
  return `<div dir="rtl" lang="fa" style="font-family:Tahoma,sans-serif;line-height:1.9;text-align:right">
<p>${escapeHtml(`سلام ${name}،`)}</p>
<p>${body}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;padding:8px 24px;border-radius:6px;background:#171717;color:#fff;text-decoration:none">${button}</a></p>
<p style="color:#666">${ignore}</p>
</div>`;
}

/** A whole page, so the file opens in a browser with the right encoding and a clickable button. */
async function saveToDisk(email: LinkEmail): Promise<string> {
  // The address becomes part of a file name; it may hold characters Windows refuses.
  const recipient = email.to.replace(/[^a-z0-9@._-]/gi, '_').slice(0, 80);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(SENT_EMAILS_DIR, `${stamp}-${email.kind}-${recipient}.html`);
  const page = `<!doctype html>
<html lang="fa" dir="rtl">
<head><meta charset="utf-8"><title>${escapeHtml(email.subject)}</title></head>
<body style="font-family:Tahoma,sans-serif;max-width:36rem;margin:2rem auto;padding:0 1rem">
<p style="color:#666">گیرنده: <bdi>${escapeHtml(email.to)}</bdi><br>موضوع: ${escapeHtml(email.subject)}</p>
<hr>
${renderHtml(email)}
</body>
</html>
`;
  await mkdir(SENT_EMAILS_DIR, { recursive: true });
  await writeFile(file, page, 'utf8');
  return file;
}

/** Never throws: a failed send is logged and the person can ask for a new link. */
async function deliver(email: LinkEmail): Promise<void> {
  if (isOutboundSuppressed()) return;
  try {
    if (env.MAIL_DRIVER === 'console') {
      // Only the path: the link stays out of the log.
      logger.info({ file: await saveToDisk(email) }, 'Email saved');
      return;
    }
    await getTransporter().sendMail({
      from: env.MAIL_FROM,
      to: email.to,
      subject: email.subject,
      text: `سلام ${email.name}،\n\n${email.body}\n${email.link}\n\n${email.ignore}`,
      html: renderHtml(email),
    });
  } catch (err) {
    logger.error({ err, to: email.to, kind: email.kind }, 'Email failed');
  }
}

interface LinkEmailInput {
  to: string;
  name: string;
  token: string;
}

export function sendVerificationEmail({ to, name, token }: LinkEmailInput): Promise<void> {
  return deliver({
    kind: 'verify',
    to,
    name,
    subject: 'تأیید ایمیل | مدیریت انبار',
    body: 'برای تأیید ایمیل خود روی پیوند زیر بزنید. این پیوند ۲۴ ساعت معتبر است و یک بار کار می‌کند.',
    button: 'تأیید ایمیل',
    link: appLink('/verify-email', token),
    ignore: 'اگر شما ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.',
  });
}

export function sendResetEmail({ to, name, token }: LinkEmailInput): Promise<void> {
  return deliver({
    kind: 'reset',
    to,
    name,
    subject: 'بازیابی رمز عبور | مدیریت انبار',
    body: 'برای تعیین رمز عبور تازه روی پیوند زیر بزنید. این پیوند ۳۰ دقیقه معتبر است و یک بار کار می‌کند.',
    button: 'تعیین رمز عبور',
    link: appLink('/reset-password', token),
    ignore: 'اگر شما این درخواست را نداده‌اید، این پیام را نادیده بگیرید؛ رمز عبور شما تغییر نمی‌کند.',
  });
}
