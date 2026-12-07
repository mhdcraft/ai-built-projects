# 07 — Password reset (later)

Status: done · Sub-PRD: [07-password-reset](../prds/07-password-reset.md) · Depends on: 01 · Branch: `feat/07-password-reset`

## Goal

Reset a forgotten password through an email link, and let a Telegram-only user set a first password the same way.

## Shared contract

`forgotPasswordSchema`, `resetPasswordSchema`.

## Slices

1. **Forgot password**
   - Server: `POST /auth/password/forgot` (same response for known and unknown emails, rate-limited); reset token hashed, 30 minutes, replaces any older token; `sendResetEmail` with `${APP_URL}/reset-password?token=…`.
   - Client: Forgot password page (email field, Send, neutral confirmation); wire the «Forgot password?» link on Login.
2. **Reset password**
   - Server: `POST /auth/password/reset` (`RESET_TOKEN_INVALID` if wrong, used or expired); clears the token.
   - Client: Reset password page (`?token=`, new password + confirmation, link to Login on success, error with link back to Forgot password).
3. **Profile link**
   - Client: «Set a password» on Profile for Telegram-only users, linking to Forgot password with the email prefilled.

## Seed data

Nothing new. Use the Telegram-only Staff from 01's seed to try setting a first password; with `MAIL_DRIVER=console` the reset email is saved in `server/sent-emails/`.

## Out of scope

Telegram OTP for reset (not used).

## Acceptance

- [x] Known and unknown emails get the same response and timing class.
- [x] A link works once and fails after 30 minutes or after a newer link is requested.
- [x] A Telegram-only user can set a password and then log in by email.
- [x] Works on a freshly seeded database with the seeded Telegram-only user.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

- `MAIL_DRIVER=console|smtp` (default `console`) replaces `MAIL_DRY_RUN`, since no real mail service is used for now. `console` saves each email (verification and reset) as an HTML file in `server/sent-emails/`, gitignored and never cleaned up by the app, so it can be opened and its button clicked. Only the file path is logged. Production requires `smtp`.
- A password needs a verified email (narrows "pending and rejected users can reset"). A pending, unverified user gets a verification link instead.
- A reset ends every session; a Profile password change ends the others. Tokens carry `User.sessionVersion`; tokens from before this count as version 0.
- 60 s cooldown per email, like resend-verification.
- Rate limits per IP: forgot 10 and reset 10 per 15 minutes.
- A reset clears no cookies (the old ones are refused), so a browser logged in as another user stays logged in.
- A reset link is checked when the form is submitted, not when the page opens.
- `/forgot-password` and `/reset-password` are open with or without a session, and do not ask who is logged in.

## Contract changes

None.
