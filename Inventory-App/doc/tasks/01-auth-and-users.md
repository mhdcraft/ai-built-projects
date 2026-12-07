# 01 — Auth and users

Status: in progress · Sub-PRD: [01-auth-and-users](../prds/01-auth-and-users.md) · Depends on: T00 · Branch: `feat/01-auth-and-users`

## Goal

Sign-up and login by email + password or Telegram OTP, email verification, httpOnly cookie sessions with refresh, Admin approval of users, the Users page and Profile.

## Shared contract

`signupSchema`, `loginSchema`, `telegramStartSchema`, `telegramStatusSchema`, `telegramVerifySchema`, `emailTokenSchema`, `emailResendSchema`, `profileUpdateSchema`, `userDto`, `meDto`, `usersQuerySchema`, `userActionSchema`.

## Slices

1. **Email sign-up, login and session** (done)
   - Server: User model and indexes; `lib/tokens.ts` (sign, verify, set and clear cookies); `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`; `requireAuth`, `requireRole('admin')`; rate limits on public routes; `npm run seed:admin`.
   - Seed: `users.seed.ts` with the seeded Admin and active Staff.
   - Client: `api-client` 401 → refresh once (shared promise) → retry → Login; `useMe()`; `RequireAuth`, `RequireRole`; Login page Email tab; Sign up page Email tab; logout in the header; Admin-only sidebar items.
2. **Email verification** (done; real Brevo delivery not yet checked)
   - Server: env rules for SMTP and production; `lib/crypto.ts` random token and SHA-256; `email-verification.service.ts` (issue, verify, resend); `lib/mailer.ts` (Brevo SMTP, `MAIL_DRY_RUN`), `sendVerificationEmail`; verify token on sign-up; `POST /auth/email/verify`, `/auth/email/resend`; `EMAIL_NOT_VERIFIED` on login.
   - Seed: pending users, verified and not verified.
   - Client: Verify email page (`?token=`); «Check your email» screen; login errors for `ACCOUNT_PENDING`, `ACCOUNT_REJECTED`, `EMAIL_NOT_VERIFIED`; resend button with 60 s countdown in the three places of the sub-PRD.
3. **Telegram OTP** (done; end to end with a real phone not yet checked)
   - Before starting: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME` must be non-empty in `server/.env`; stop and ask if not. The bot is reached directly (or by system VPN): no proxy code.
   - Server:
     - `config/env.ts`: the two bot variables are required; `TELEGRAM_WEBHOOK_SECRET` too when `TELEGRAM_MODE=webhook`. `server/.env.example` documents the manual `setWebhook` call.
     - `lib/crypto.ts`: add a 6-digit code generator (`randomToken` and `sha256` exist).
     - `lib/telegram.ts`: one grammY `Bot`; `sendMessage` checks `isOutboundSuppressed()` and never throws; polling start and stop wired in `server.ts`; a polling failure does not stop the API.
     - `modules/telegram/`: `otp-request.model.ts` (TTL on `expiresAt`, unique `tokenHash`), `otp.service.ts` (all rules), `telegram.handlers.ts` (parses `/start`, calls the service), `POST /telegram/webhook` with the secret-header check.
     - `POST /auth/telegram/start`, `GET /auth/telegram/:requestId` (`telegramName` only for sign-up), `POST /auth/telegram/:requestId/resend`, `POST /auth/telegram/verify`.
     - `verify`: wrong tries are counted atomically and the fifth locks. Login consumes the request, then checks the user (same status check as email login). Sign-up: a correct code sets `codeVerifiedAt` and a 10-minute life; without name and email it answers `VALIDATION_ERROR` with those fields (as `telegramVerifySchema` describes); `DUPLICATE_EMAIL` leaves the request usable; then consume, `createUser`, issue the email verification, and undo the consume if creation fails.
     - `middleware/error-handler.ts`: map the `telegramUserId` duplicate key to `TELEGRAM_ALREADY_LINKED`.
     - Rate limits per IP per 15 min: start 20, resend 20, verify 30, status polling 1500 (an office shares one IP).
   - Seed: an Admin with a fake linked Telegram (exists) and a Telegram-only Staff (fake IDs, no password, so `users.seed.ts` must skip the password for them). Nothing is sent while seeding.
   - Client:
     - Add `qrcode.react`.
     - `lib/api-client.ts`: add `/auth/telegram/verify` to `NO_REFRESH_URLS`, otherwise `ACCOUNT_PENDING` there runs the session-expired handler and clears the mutation cache.
     - Hooks in `features/auth/api.ts` (status polls every 2 s while `waiting` or `code_sent`), keys in `lib/query-keys.ts`.
     - One `telegram-flow.tsx` for both pages: button → deep link + QR → 6-digit input (Persian digits accepted) with resend countdown → name and email for sign-up → the existing «Check your email» screen.
     - Errors `OTP_INVALID`, `OTP_EXPIRED`, `OTP_LOCKED`, `DUPLICATE_EMAIL`, `TELEGRAM_ALREADY_LINKED`, `TELEGRAM_NOT_LINKED` and the account states (on `EMAIL_NOT_VERIFIED`, `resend-verification.tsx` with an email field).
     - shadcn `Tabs` on Login and Sign up, Email open by default.
   - End to end (needs a phone): sign up with a real Telegram, verify the email from the log, set `status: 'active'` in Compass, log in.
   - After this slice: one `/code-review` over slices 2 and 3 (diff from `0681fc6`) and its fixes. Slice 2 gets no separate review.
4. **Users admin** (done; Telegram notices and the sign-up replacement not yet checked with a real phone) (behaviour rules are in the sub-PRD, «Admin actions»)
   - Server (`modules/users/`): `user.routes.ts`, `user.controller.ts`, `user-admin.service.ts`.
     - `GET /users`: `status`, `search` (escaped, name or email), sort `{ createdAt: -1, _id: -1 }`.
     - `PATCH /users/:id`: self → `FORBIDDEN`; `role` with reject or block → `VALIDATION_ERROR`; one conditional update (approve: pending + verified; reject: pending; block: active; reactivate: rejected + verified; role only: active). No match: `NOT_FOUND`, `EMAIL_NOT_VERIFIED` or `VALIDATION_ERROR`. Same role → 200, no notice.
     - If blocking or demoting an Admin leaves no active Admin, undo it and answer `FORBIDDEN`.
     - Never answer `ACCOUNT_REJECTED` / `ACCOUNT_PENDING` about the target: the client would end its own session.
   - Server (`modules/telegram/`): the Telegram sign-up replacement rule; the user write also unsets the old verify token.
   - Seed: an unverified declined sign-up and a verified blocked former Staff (blocked through the admin service).
   - Client (`features/users/`): Users page with Pending / Active / Rejected tabs, debounced search, state in the URL; columns and actions from the sub-PRD, none on your own row; `ConfirmDialog` gains a `children` slot for the role picker; Approve and Re-activate disabled until verified; sidebar badge with all pending users (Admin only, refetched every 60 s); a «sign up again» hint on the Telegram «check your email» screen.
5. **Profile** (done; linking not yet checked with a real phone, and the page not yet checked in a browser)
   - Server: `PATCH /profile` (`modules/auth/profile.*`): wrong current password is `VALIDATION_ERROR` on `currentPassword`, never 401; no password → `VALIDATION_ERROR`; clears reset token fields; password changes limited to 10 per 15 min.
   - Server: `link` purpose. `/auth/telegram/start` and `/verify` need a session for `link` only; the verifier must be the user who started it, checked before the code; already linked → `TELEGRAM_ALREADY_LINKED`; sets no cookies.
   - Client: `api-client` keeps `/auth/telegram/verify` out of account-state session expiry but lets it refresh on 401; exports `refreshSession`.
   - Client: Profile page: edit name (email read-only), linked methods, link Telegram only when not linked, change password then `refreshSession()`; without a password, a button to `/forgot-password?email=…`.

## Seed data

`users.seed.ts`, upserted by email, password `SEED_USER_PASSWORD`:

| Who | Role | Status | Notes |
| --- | --- | --- | --- |
| Seeded Admin (`seed:admin`) | admin | active | Verified |
| 1 more Admin | admin | active | Verified, fake linked Telegram |
| 5 Staff | staff | active | Verified; one is Telegram-only (no password) |
| 3 sign-ups | staff | pending | 2 verified (Approve enabled), 1 not verified |
| 2 users | staff | rejected | One declined sign-up, one blocked Staff |

Persian names, Latin emails such as `staff1@example.test`.

## Out of scope

Password reset and «Forgot password?» flow (07); the link appears on Login but its page comes in 07.

## Acceptance

- [x] Email sign-up creates a pending user and sends (or logs) a verification email; the link verifies once and fails after use or 24 hours.
- [ ] Telegram sign-up and login work end to end with the bot in long-polling mode; wrong code ×5 locks the request; resend is blocked for 60 s.
- [x] Pending, unverified, and rejected users cannot log in and get the right error code.
- [ ] Admin can approve only verified users; cannot reject self or demote the last Admin; Telegram notice sent when linked.
- [ ] Cookies have the right flags; no token in any response body; refresh-and-retry works on the client.
- [x] A blocked user's next request returns 401/403.
- [ ] Profile can link Telegram and change password.
- [x] `npm run seed -w @inv/server -- --reset` creates every user in the table; a second run changes nothing; the Users page shows data in all three tabs.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

Slice 1 (email sign-up, login and session):

- Wrong email or wrong password: `UNAUTHORIZED` (401) with the same message for both, no new error code.
- Login checks the password first, then the status (`ACCOUNT_PENDING` / `ACCOUNT_REJECTED`, 403), so status is not revealed without the password. Slice 2 adds `EMAIL_NOT_VERIFIED` before `ACCOUNT_PENDING`.
- Tokens are stateless and carry only `sub` and `typ` (`access` / `refresh`); the role is always read from the database. `/auth/refresh` and `/auth/logout` answer 204 with no body. A stolen refresh token stays valid until it expires or the user is blocked (no revocation list).
- `POST /auth/signup` returns 201 with the pending `userDto` and never logs in. The Sign up page shows an "awaiting Admin approval" screen; slice 2 replaces it with «check your email».
- Rate limits per IP: login and signup 10 per 15 minutes, refresh 60 per 15 minutes (`RATE_LIMITED`).
- The `User` model has every field and index of the sub-PRD from the start (Telegram, verify and reset fields too); `OtpRequest` waits for slice 3.
- `seed:admin` needs `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, creates or repairs an active verified Admin and never overwrites an existing password.
- The default dev Admin (`admin@example.test`, password `SEED_USER_PASSWORD`) exists only in `server/src/seed/users.seed.ts`. The server never creates an Admin on its own, and `seed:admin` has no fallback to it.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are now required (min 32 characters) in the env schema.
- Client: no tabs on Login and Sign up until slice 3. After login the person returns to the page they asked for (`location.state.from`). A blocked account refused on any normal request ends the session client-side.
- Fixed a T00 mistake: the axios base URL was `${VITE_APP_URL}/api` (cross-origin, no CORS, cookies would not work). It is the relative `/api` now, as `client/CLAUDE.md` says, and the unused `VITE_*` lines are gone from `client/.env.example`.

Slices 2 and 3 (settled before implementation; behaviour rules are in the sub-PRD):

- Slice 2 is verified with `MAIL_DRY_RUN=true` (link read from the log). The Brevo transport is written; real delivery is checked later.
- Mail and bot send failures are logged and never fail the request; mail is not awaited.
- The verification email is Persian, RTL, HTML + text, and says to ignore it if you did not sign up. Link: `${APP_URL}/verify-email?token=…`.
- `POST /auth/email/verify` answers 204. Resend always answers the same 200 message and only sends to a pending, unverified user whose last link is at least 60 s old.
- Email rate limits per IP per 15 min: verify 10, resend 10.
- A code that expires while its request is alive gives `OTP_EXPIRED` and can be resent. A resend before 60 s gives `RATE_LIMITED`. A missing, consumed or TTL-deleted request reads as `expired`, and the page offers «start again».
- Telegram login with no linked user: `TELEGRAM_NOT_LINKED` with its own Persian message and a link to Sign up. Sign-up with a linked Telegram: `TELEGRAM_ALREADY_LINKED` with a link to Login.
- Telegram login refreshes the stored chat ID and username.
- `purpose: 'link'` is refused (`VALIDATION_ERROR`) until slice 5.
- A page refresh drops the Telegram flow; the person starts again.
- No shared contract changes are expected.
- No spec or ticket issues: the sub-PRD and the slices above serve as both.
- For slice 4: re-activating a never-verified rejected sign-up would create an active, unverified user. Slice 4 must decide how to handle it.

Slice 3 (Telegram OTP):

- No new code is sent once a request is more than 8 minutes old (`OTP_EXPIRED`, start again), so every sent code gets its full 2 minutes inside the 10-minute cap. The sign-up window after a correct code may run past the cap.
- A polling failure is logged and not retried; restart the server.
- A webhook update whose handling fails is logged by message only and answered 200, as polling drops it. The raw grammY error carries the bot token and must never be logged.
- `OtpRequest` ids are random ObjectIds: the id is the only handle on the public status, resend and verify routes.
- The `TELEGRAM_NOT_LINKED` and `OTP_LOCKED` messages were reworded on both sides.
- Switching tabs on Login or Sign up drops a started Telegram flow, as a page refresh does.

Slices 4 and 5 (settled before implementation; behaviour rules are in the sub-PRD):

- Settles the two open points above: re-activation needs a verified email, and signing up again replaces a mistyped Telegram sign-up.
- No shared contract changes are expected.
- Name rules come from `personName`; email cannot be changed. A new password equal to the current one is accepted.
- `approvedBy` / `approvedAt` are written on approve and re-activate and kept on block.
- No Telegram message for linking or a password change.
- An Admin demoted by someone else keeps the old menu until `me` is refetched; the server refuses their calls at once.

Slice 5 (Profile):

- A `link` verify from a user who did not start the request is `FORBIDDEN`, and uses up no attempt.
- A user who already has Telegram gets `TELEGRAM_ALREADY_LINKED` with its own message («your account is already linked»).
- The password limit counts only requests with `newPassword`, per IP; name changes are never limited by it.
- A failed `refreshSession()` after a password change is ignored: the password has already changed.

Left open by the review of slices 2 and 3:

- The resend countdown relies on the device clock (capped at 60 s); a fast clock shortens it and the server answers `RATE_LIMITED`.

Left open by the review of slices 4 and 5:

- A user blocked while linking Telegram sees the refusal on Profile and is signed out only on their next request, because `/auth/telegram/verify` never ends the session by account state.

Changes asked for after slice 5:

- A Telegram request allows 5 resends (`OtpRequest.sends`). A resend past the limit is `RATE_LIMITED` with its own message; the last code stays usable.
- Profile: Telegram unlink (`DELETE /profile/telegram`, confirm dialog only, no password re-entry) replaces the old "linked once, never removed" rule; Telegram-only users are told to set a password first. The email shows a verified/unverified badge.
- `User.emailVerifiedAt` (date) is replaced by `User.emailVerified` (boolean); the time of verification is no longer kept. There is no migration: an existing database is re-seeded or converted by hand.

## Contract changes

- New error code `PASSWORD_REQUIRED` (409): unlinking Telegram needs a password so the user keeps a login method. Added to shared `ERROR_STATUS` and both Persian message maps.
- `telegramStatusSchema` gained `resendsLeft`, so the page can disable the resend button once the limit is reached.
