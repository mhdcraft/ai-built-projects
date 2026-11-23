# 07 — Password reset (later)

Status: todo · Sub-PRD: [07-password-reset](../prds/07-password-reset.md) · Depends on: 01 · Branch: `feat/07-password-reset`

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

Nothing new. Use the Telegram-only Staff from 01's seed to try setting a first password; with `MAIL_DRY_RUN=true` the reset link appears in the server log.

## Out of scope

Telegram OTP for reset (not used).

## Tests

- Same response for known and unknown emails.
- Token single use; fails after 30 minutes; fails after a newer link is requested.
- Pending and rejected users can reset but still cannot log in.
- Telegram-only user sets a password, then logs in by email.

## Acceptance

- [ ] Known and unknown emails get the same response and timing class.
- [ ] A link works once and fails after 30 minutes or after a newer link is requested.
- [ ] A Telegram-only user can set a password and then log in by email.
- [ ] Works on a freshly seeded database with the seeded Telegram-only user.
- [ ] `npm test`, `npm run lint`, `npm run typecheck -w @inv/server` pass.

## Decisions

## Contract changes
