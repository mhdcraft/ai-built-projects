# 01 — Auth and users

Sign-up and login with Telegram OTP or email + password, email verification, admin approval, cookies, the Profile page and the Users admin page. Password reset is in `07-password-reset.md`.

**Depends on:** 00.

## Rules

- Two roles, `admin` and `staff`. Approved sign-ups get `staff`. The first Admin is created by a seed script, already verified and active.
- **One account per person.** Every account has a name and an email. Each email and each Telegram account belongs to exactly one user. Signing up with an email or Telegram account that is already registered is refused: «This email (or Telegram account) is already registered. Log in instead.»
- A user logs in with a password, a linked Telegram account, or both. The other method can be linked later on Profile.

**Account states**

| Status | Meaning | Can log in |
| --- | --- | --- |
| `pending` | Just signed up. Must verify email before an Admin can approve | No |
| `active` | Approved, with a role | Yes |
| `rejected` | Sign-up declined, or an active user blocked. An Admin can set them back to `active`; their history is kept | No |

Transitions: sign-up → `pending`; Admin approves (only after email verified) → `active`; Admin rejects → `rejected`; Admin blocks `active` → `rejected`; Admin re-activates `rejected` → `active` (only after email verified). An Admin cannot reject themselves or demote the last remaining Admin. Every transition and every role change sends the user a Telegram message if Telegram is linked; no email is sent.

**Admin actions**

- A move that does not fit the user's current status is refused with `VALIDATION_ERROR`.
- An Admin cannot act on their own account at all (`FORBIDDEN`).
- A role can be changed only on `active` users. Approve and Re-activate set the role, Staff by default.
- A never-verified `rejected` user cannot be re-activated (`EMAIL_NOT_VERIFIED`).
- The Users list is searchable by name and email and shows the newest sign-up first.
- Signing up with Telegram again, from the Telegram account of a `pending`, unverified, password-less user, replaces that user's name and email, cancels the old verification link and sends a new one.
- Telegram can be linked once at a time. A user with a password can unlink it from the profile (confirm dialog) and then link another account. Without a password unlinking is refused with `PASSWORD_REQUIRED` and the profile points to «set a password», so an account never loses its last login method.
- The profile shows a «تأیید شده» / «تأیید نشده» badge for the email.
- After a password change the client refreshes its session; other devices stay logged in.

### Telegram OTP (deep link or QR code)

1. The user clicks «Log in with Telegram» or «Sign up with Telegram» (opening the tab alone creates nothing). The server creates an OtpRequest with a random token (valid 5 minutes) and returns a `t.me/<bot>?start=<token>` deep link. The page shows the link and a QR code of it.
2. The user opens the bot, which receives `/start <token>`, stores the Telegram user ID and chat ID on the request, and replies with a 6-digit code. The first Telegram account to open the link owns the request; any other account is told the link is already used. The same account pressing Start again gets a new code once 60 seconds have passed.
3. The page polls the request every 2 seconds and shows the code input once the status is `code_sent`.
4. The code is valid 2 minutes and can be resent after 60 seconds. A request allows 5 wrong attempts in total (then `locked`); a resend does not reset the count. A request allows 5 resends (6 codes in all, counting Start pressed again in the bot); after that no new code is sent, but the last one can still be entered. Every code sent gets its full 2 minutes: the request is extended when needed, never past 10 minutes after creation. Codes and tokens are stored hashed. The bot message says what the code is for and not to share it.
5. On success:
   - **login:** an active user linked to that Telegram ID gets cookies. No linked user → «No account is linked to this Telegram. Sign up?». Pending or rejected → the matching error.
   - **signup:** first the code alone is checked. A correct code is remembered, and the user then has 10 minutes to enter name (prefilled from Telegram) and email; a pending user is created and a verification email is sent. A refused email (`DUPLICATE_EMAIL`) can be corrected without a new code. An already linked Telegram account is refused at the code step.
   - **link:** the Telegram account is attached to the logged-in user.

### Email + password

- Sign up: name, email, password (≥ 8 characters), confirmation → pending user + verification email.
- Log in: email + password.
- Email is the tab open by default on Login and Sign up; the tab order is Telegram, Email.

### Email verification

- Every sign-up sends a verification link (by `MAIL_DRIVER`). The token is random, stored hashed, valid 24 hours, single use.
- Opening the link sets `emailVerified` and shows «Email verified. An Admin will review your account soon.»
- A pending, unverified user who tries to log in gets `EMAIL_NOT_VERIFIED` and a «Resend verification email» button (allowed after 60 seconds; replaces the old token). The resend endpoint always returns the same response.
- Resend is offered in three places: «Check your email» after sign-up (the countdown starts at once), the login `EMAIL_NOT_VERIFIED` error, and the Verify email error for a used or expired link. Where the page does not know the address (Telegram login, Verify email), the person types it.
- Login status order: `ACCOUNT_REJECTED`, then `EMAIL_NOT_VERIFIED`, then `ACCOUNT_PENDING`.
- `MAIL_DRIVER=smtp` sends through Nodemailer + Brevo SMTP. `console` (the default) sends nothing and saves each email as an HTML file in `server/sent-emails/`. With `NODE_ENV=production` the server refuses to start unless `MAIL_DRIVER=smtp` and the SMTP variables are set.

### Tokens and cookies

- On login the server sets `access_token` (JWT, 1 hour) and `refresh_token` (JWT, 30 days, `Path=/api/auth/refresh`) with `Set-Cookie`. Both `HttpOnly`, `Secure` in production, `SameSite=Strict`. Tokens never appear in the body or in localStorage.
- Tokens are stateless. On a 401, the client calls `POST /api/auth/refresh` once, then retries the original request. If refresh fails, it goes to Login.
- The auth middleware loads the user on every request and refuses anyone not `active`, so blocking works on the next request.
- Logout clears both cookies.

## Data

**User**

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required |
| email | String | Required, unique, lowercase |
| passwordHash | String | Optional. bcrypt. Never returned |
| telegramUserId | String | Optional, unique when set (partial index) |
| telegramChatId | String | Set with telegramUserId |
| telegramUsername | String | Optional, display only |
| role | `admin` \| `staff` | Default `staff` |
| status | `pending` \| `active` \| `rejected` | Default `pending` |
| approvedBy / approvedAt | ObjectId → User / Date | Set on approval |
| emailVerified | Boolean | Default `false`; `true` once verified. Required before approval |
| verifyTokenHash / verifyTokenExpiresAt | String / Date | Verification link; cleared when used |
| resetTokenHash / resetTokenExpiresAt | String / Date | Used by sub-PRD 07 |
| sessionVersion | Number | Default `0`; raised on every password change. Tokens signed with an older value are refused (see 07) |

**OtpRequest** (TTL-deleted)

| Field | Type | Rules |
| --- | --- | --- |
| purpose | `login` \| `signup` \| `link` | Required |
| tokenHash | String | SHA-256 of the 32-byte base64url deep-link token; unique |
| user | ObjectId → User | Set for `link`, and after a match for `login` |
| telegramUserId / telegramChatId | String | Set when the bot receives `/start <token>` |
| codeHash | String | Hash of the 6-digit code |
| codeExpiresAt | Date | 2 minutes after the code is sent |
| codeVerifiedAt | Date | Sign-up only: set when the right code is entered, before name and email |
| telegramName / telegramUsername | String | From the Telegram profile; the name prefills sign-up |
| attempts | Number | Locked at 5 |
| sends | Number | Codes sent; no more after 6 (the first and 5 resends) |
| resendAvailableAt | Date | 60 seconds after the last send |
| consumedAt | Date | Single use |
| expiresAt | Date | 5 minutes after creation, extended by a code send (cap: 10 minutes after creation) or by a verified sign-up code (10 minutes from then); TTL index |

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | /auth/telegram/start | Public (`link`: Any) | `{ purpose }` → `{ requestId, deepLink }` |
| GET | /auth/telegram/:requestId | Public | `{ status: waiting \| code_sent \| expired \| locked, resendAvailableAt?, resendsLeft? }` |
| POST | /auth/telegram/:requestId/resend | Public | New code after 60 s |
| POST | /auth/telegram/verify | Public | `{ requestId, code, name?, email? }`. login → cookies; signup (name + email required) → pending user; link → attaches Telegram |
| POST | /telegram/webhook | Telegram | Bot updates; checks `X-Telegram-Bot-Api-Secret-Token` |
| POST | /auth/signup | Public | `{ name, email, password }` → pending user |
| POST | /auth/login | Public | `{ email, password }` → cookies |
| POST | /auth/email/verify | Public | `{ token }` |
| POST | /auth/email/resend | Public | `{ email }`; same response whether or not it exists |
| POST | /auth/refresh | Refresh cookie | New access and refresh cookies |
| POST | /auth/logout | Any | Clears cookies |
| GET | /auth/me | Any | Current user |
| PATCH | /profile | Any | `{ name?, currentPassword?, newPassword? }` |
| DELETE | /profile/telegram | Any | Unlinks Telegram; `PASSWORD_REQUIRED` without a password, `TELEGRAM_NOT_LINKED` if none |
| GET | /users?status=&page=&limit= | Admin | Users by status |
| PATCH | /users/:id | Admin | `{ action: approve \| reject \| block \| reactivate, role? }` or `{ role }` |

## Shared contract

`signupSchema`, `loginSchema`, `telegramStartSchema`, `telegramStatusSchema`, `telegramVerifySchema`, `emailTokenSchema`, `emailResendSchema`, `profileUpdateSchema`, `userDto` (no hashes or tokens; `emailVerified: boolean`, `telegramLinked: boolean`), `meDto`, `usersQuerySchema`, `userActionSchema`.

## Server

- User and OtpRequest models with the indexes above; seed script `npm run seed:admin` reading `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- `auth` module: signup, login, refresh, logout, me, email verify and resend, profile.
- `telegram` module: grammY bot (long polling in dev, webhook in prod; the webhook is registered by hand, not by the server). `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME` are required in every environment, `TELEGRAM_WEBHOOK_SECRET` when `TELEGRAM_MODE=webhook`, `/start <token>` handler, code generation, `sendMessage(chatId, text)` helper reused for notices and alerts (sub-PRD 04).
- `mail` lib: Nodemailer transport for Brevo SMTP; `sendVerificationEmail`; saves to `server/sent-emails/` instead of sending when `MAIL_DRIVER=console`.
- Middleware: `requireAuth` (reads `access_token`, loads user, rejects non-active), `requireRole('admin')`, rate limits on all public auth routes.
- `users` module: list by status; approve (409/403 with `EMAIL_NOT_VERIFIED` if not verified), reject, block, re-activate, change role; last-admin and self guards; Telegram notice after each change.

## Client

- Pages: Login (Telegram tab: deep link + QR via `qrcode.react`, polling, 6-digit input with resend countdown; Email tab: email, password, «Forgot password?» link), Sign up (same tabs; Telegram tab asks name + email after verification), Verify email (reads `?token=`), Profile, Users (Admin).
- `apiClient`: `fetch` with `credentials: 'include'`; on 401 calls refresh once, retries, else redirects to Login.
- `useMe()` query; route guards `RequireAuth` and `RequireRole('admin')`; sidebar shows Users and Settings only to Admins, with a pending-count badge on Users.
- Clear messages for `ACCOUNT_PENDING`, `ACCOUNT_REJECTED`, `EMAIL_NOT_VERIFIED` (with resend button), `OTP_INVALID`, `OTP_EXPIRED`, `OTP_LOCKED`, `DUPLICATE_EMAIL`, `TELEGRAM_ALREADY_LINKED`.
- Users page: tabs Pending / Active / Rejected; columns name, email with Verified badge, Telegram username, role, status, sign-up date; actions Approve (disabled until verified), Reject, Change role, Block, Re-activate, each with a confirm dialog.

## Acceptance

- [ ] Email sign-up creates a pending user and sends (or logs) a verification email; the link verifies once and fails after use or 24 hours.
- [ ] Telegram sign-up and login work end to end with the bot in long-polling mode; wrong code ×5 locks the request; resend is blocked for 60 s.
- [ ] Pending, unverified, and rejected users cannot log in and get the right error code.
- [ ] Admin can approve only verified users; cannot reject self or demote the last Admin; Telegram notice sent when linked.
- [ ] Cookies have the right flags; no token in any response body; refresh-and-retry works on the client.
- [ ] A blocked user's next request returns 401/403.
- [ ] Profile can link Telegram and change password.
