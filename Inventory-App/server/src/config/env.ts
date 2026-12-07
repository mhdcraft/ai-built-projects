import { z } from 'zod';

/** Blank values in .env count as "not set", so optional variables can stay empty in .env.example. */
const optionalString = z.preprocess((v) => (v === '' ? undefined : v), z.string().optional());

/** A variable the app cannot run without; blank counts as missing. */
const required = z.string({ error: 'is required' }).trim().min(1, 'is required');

// Variables used by later tasks and the admin seed are optional here; each task tightens its own
// variables when it starts using them.
const SMTP_KEYS = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'] as const;

const envObject = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1),
  APP_URL: z.url().default('http://localhost:5173'),

  // Separate secrets so a refresh token can never pass as an access token.
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'must be at least 32 characters'),

  TELEGRAM_BOT_TOKEN: required,
  // Used to build t.me links, which take the name without the «@» people often copy with it.
  TELEGRAM_BOT_USERNAME: required.transform((v) => v.replace(/^@/, '')),
  TELEGRAM_MODE: z.enum(['polling', 'webhook']).default('polling'),
  TELEGRAM_WEBHOOK_SECRET: optionalString,

  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  MAIL_FROM: optionalString,
  // console saves each email to server/sent-emails instead of sending it.
  MAIL_DRIVER: z.enum(['console', 'smtp']).default('console'),

  ADMIN_NAME: optionalString,
  ADMIN_EMAIL: optionalString,
  ADMIN_PASSWORD: optionalString,

  SEED_USER_PASSWORD: optionalString,
});

export const envSchema = envObject.superRefine((value, ctx) => {
  // A production deploy that forgets MAIL_DRIVER would never send mail, and would keep live
  // password reset links on the server's disk.
  if (value.NODE_ENV === 'production' && value.MAIL_DRIVER !== 'smtp') {
    ctx.addIssue({ code: 'custom', path: ['MAIL_DRIVER'], message: 'must be smtp in production' });
  }
  // Without it anyone who finds the webhook URL could post fake bot updates.
  if (value.TELEGRAM_MODE === 'webhook' && !value.TELEGRAM_WEBHOOK_SECRET) {
    ctx.addIssue({
      code: 'custom',
      path: ['TELEGRAM_WEBHOOK_SECRET'],
      message: 'is required when TELEGRAM_MODE=webhook',
    });
  }
  if (value.MAIL_DRIVER !== 'smtp') return;
  for (const key of SMTP_KEYS) {
    if (!value[key]) {
      ctx.addIssue({ code: 'custom', path: [key], message: 'is required when MAIL_DRIVER=smtp' });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables:\n${problems}`);
  }
  return result.data;
}

/** The only place that reads process.env. Import `env` everywhere else. */
export const env = parseEnv(process.env);
