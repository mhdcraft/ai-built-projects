# 07 — Password reset (later)

Reset a forgotten password through an email link. Telegram OTP is not used for reset. Scheduled after the main phases; it reuses the mail setup from 01.

**Depends on:** 01 (User model, mail lib).

## Rules

- «Forgot password?» on Login opens a page with an email field. The server emails a reset link through Nodemailer + Brevo SMTP.
- The response is always «If this email is registered, a link has been sent», so the form never reveals which emails exist.
- The token is random, stored hashed in `resetTokenHash`, valid 30 minutes (`resetTokenExpiresAt`), single use. A new request replaces the old token.
- The link opens a page with new password (≥ 8 characters) and confirmation. Success clears the token.
- A Telegram-only user can use the same flow to set a password for the first time.
- Pending and rejected users can reset a password, but still cannot log in until active.
- Rate-limited per IP like the other public auth routes.

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | /auth/password/forgot | Public | `{ email }`; same response whether or not it exists |
| POST | /auth/password/reset | Public | `{ token, newPassword }`; `RESET_TOKEN_INVALID` if wrong, used or expired |

## Shared contract

`forgotPasswordSchema`, `resetPasswordSchema`.

## Server (S07)

- Handlers in the `auth` module; `sendResetEmail` in the mail lib with a link to `${APP_URL}/reset-password?token=…`.
- Tests: token single use, expiry, replacement by a new request, identical responses for known and unknown emails.

## Client (C07)

- **Forgot password page:** email field, Send button, then the neutral confirmation message.
- **Reset password page:** reads `?token=`, new password and confirmation; on success links to Login; on `RESET_TOKEN_INVALID` shows an error with a button back to Forgot password.
- Profile: «Set a password» for Telegram-only users links to Forgot password with the email prefilled.

## Acceptance

- [ ] Known and unknown emails get the same response and timing class.
- [ ] A link works once and fails after 30 minutes or after a newer link is requested.
- [ ] A Telegram-only user can set a password and then log in by email.
