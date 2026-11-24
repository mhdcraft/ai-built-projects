# 01 — Auth and users

Status: todo · Sub-PRD: [01-auth-and-users](../prds/01-auth-and-users.md) · Depends on: T00 · Branch: `feat/01-auth-and-users`

## Goal

Sign-up and login by email + password or Telegram OTP, email verification, httpOnly cookie sessions with refresh, Admin approval of users, the Users page and Profile.

## Shared contract

`signupSchema`, `loginSchema`, `telegramStartSchema`, `telegramStatusSchema`, `telegramVerifySchema`, `emailTokenSchema`, `emailResendSchema`, `profileUpdateSchema`, `userDto`, `meDto`, `usersQuerySchema`, `userActionSchema`.

## Slices

1. **Email sign-up, login and session** (done; `seed -- --reset` still to be run against the local MongoDB)
   - Server: User model and indexes; `lib/tokens.ts` (sign, verify, set and clear cookies); `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`; `requireAuth`, `requireRole('admin')`; rate limits on public routes; `npm run seed:admin`.
   - Seed: `users.seed.ts` with the seeded Admin and active Staff.
   - Client: `api-client` 401 → refresh once (shared promise) → retry → Login; `useMe()`; `RequireAuth`, `RequireRole`; Login page Email tab; Sign up page Email tab; logout in the header; Admin-only sidebar items.
2. **Email verification**
   - Server: `lib/mailer.ts` (Brevo SMTP, `MAIL_DRY_RUN`), `sendVerificationEmail`; verify token on sign-up; `POST /auth/email/verify`, `/auth/email/resend`; `EMAIL_NOT_VERIFIED` on login.
   - Seed: pending users, verified and not verified.
   - Client: Verify email page (`?token=`); «Check your email» screen; login errors for `ACCOUNT_PENDING`, `ACCOUNT_REJECTED`, `EMAIL_NOT_VERIFIED` with a resend button and 60 s countdown.
3. **Telegram OTP**
   - Server: OtpRequest model (TTL); `lib/telegram.ts` (grammY, polling in dev, webhook in prod) with `sendMessage`; `/start <token>` handler → `otp.service`; `POST /auth/telegram/start`, `GET /auth/telegram/:requestId`, `POST …/resend`, `POST /auth/telegram/verify` for `login` and `signup`; `POST /telegram/webhook` with secret check.
   - Seed: an Admin with a fake linked Telegram and a Telegram-only Staff (fake IDs; never messaged because Telegram is stubbed while seeding).
   - Client: Telegram tab on Login and Sign up: deep link + QR (`qrcode.react`), 2 s polling, 6-digit input, resend countdown, name + email step on sign-up; errors `OTP_INVALID`, `OTP_EXPIRED`, `OTP_LOCKED`, `DUPLICATE_EMAIL`, `TELEGRAM_ALREADY_LINKED`.
4. **Users admin**
   - Server: `GET /users?status=`, `PATCH /users/:id` (approve only if verified, reject, block, re-activate, change role); self and last-Admin guards; Telegram notice after each change.
   - Seed: rejected users (one declined sign-up, one blocked former Staff).
   - Client: Users page with Pending / Active / Rejected tabs, columns and actions from the sub-PRD, confirm dialogs, Approve disabled until verified; pending-count badge in the sidebar.
5. **Profile**
   - Server: `PATCH /profile` (name, change password); `link` purpose on the Telegram flow.
   - Client: Profile page: edit name, linked methods, link Telegram (same deep-link flow), change password.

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

## Tests

- Server: cookie flags; no token in any body; refresh; blocked user's next request refused; verify token single use and 24 h expiry; OTP 5 wrong attempts → locked, resend blocked for 60 s, code expiry; approve before verify refused; self-reject and last-Admin demotion refused; notice sent only when Telegram linked (stubbed).
- Client: refresh-and-retry in `api-client`; form field errors from `error.fields`; Admin-only sidebar items hidden for Staff; Approve disabled for unverified users.

## Acceptance

- [ ] Email sign-up creates a pending user and sends (or logs) a verification email; the link verifies once and fails after use or 24 hours.
- [ ] Telegram sign-up and login work end to end with the bot in long-polling mode; wrong code ×5 locks the request; resend is blocked for 60 s.
- [ ] Pending, unverified, and rejected users cannot log in and get the right error code.
- [ ] Admin can approve only verified users; cannot reject self or demote the last Admin; Telegram notice sent when linked.
- [ ] Cookies have the right flags; no token in any response body; refresh-and-retry works on the client.
- [ ] A blocked user's next request returns 401/403.
- [ ] Profile can link Telegram and change password.
- [ ] `npm run seed -w @inv/server -- --reset` creates every user in the table; a second run changes nothing; the Users page shows data in all three tabs.
- [ ] `npm test`, `npm run lint`, `npm run typecheck` pass.

## Decisions

Slice 1 (email sign-up, login and session):

- Wrong email or wrong password: `UNAUTHORIZED` (401) with the same message for both, no new error code.
- Login checks the password first, then the status (`ACCOUNT_PENDING` / `ACCOUNT_REJECTED`, 403), so status is not revealed without the password. Slice 2 adds `EMAIL_NOT_VERIFIED` before `ACCOUNT_PENDING`.
- Tokens are stateless and carry only `sub` and `typ` (`access` / `refresh`); the role is always read from the database. `/auth/refresh` and `/auth/logout` answer 204 with no body. A stolen refresh token stays valid until it expires or the user is blocked (no revocation list).
- `POST /auth/signup` returns 201 with the pending `userDto` and never logs in. The Sign up page shows an "awaiting Admin approval" screen; slice 2 replaces it with «check your email».
- Rate limits per IP: login and signup 10 per 15 minutes, refresh 60 per 15 minutes (`RATE_LIMITED`). Off under `NODE_ENV=test`.
- The `User` model has every field and index of the sub-PRD from the start (Telegram, verify and reset fields too); `OtpRequest` waits for slice 3.
- `seed:admin` needs `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, creates or repairs an active verified Admin and never overwrites an existing password.
- The default dev Admin (`admin@example.test`, password `SEED_USER_PASSWORD`) exists only in `server/src/seed/users.seed.ts`. The server never creates an Admin on its own, and `seed:admin` has no fallback to it.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are now required (min 32 characters) in the env schema.
- Client: no tabs on Login and Sign up until slice 3. After login the person returns to the page they asked for (`location.state.from`). A blocked account refused on any normal request ends the session client-side.
- Fixed a T00 mistake: the axios base URL was `${VITE_APP_URL}/api` (cross-origin, no CORS, cookies would not work). It is the relative `/api` now, as `client/CLAUDE.md` says, and the unused `VITE_*` lines are gone from `client/.env.example`.

## Contract changes
