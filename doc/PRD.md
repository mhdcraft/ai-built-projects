# PRD — Product Inventory Manager

Nov 23, 2026 · @Mohammad

## Overview

A web app where a small team keeps product stock accurate. Every quantity change is recorded as a stock movement, so the history always explains the current count. The UI is Persian (RTL), with prices in Toman and dates in the Jalali calendar.

**Goals**

- Each product's quantity always equals the sum of its recorded movements.
- Staff can find a product, then ship, receive or adjust its stock in two clicks or fewer.
- Low-stock and out-of-stock products are easy to see on the Dashboard and in the product filters.
- Admins control who has access (sign-up with approval) and what each role can do.

**Non-goals (v1)**

- Multiple warehouses or locations
- Purchase orders, invoices and customer records (the customer on a ship is free text)
- Barcode scanning, product variants
- CSV import or export
- Permanently deleting products or categories

**Tech stack**

| Layer | Choice |
| --- | --- |
| Client | React.js, Tailwind CSS, shadcn/ui (RTL) |
| Server state | TanStack Query (caching, mutations, optimistic updates) |
| Tables | TanStack Table (server-side sorting and pagination) with shadcn table styling |
| Forms and validation | React Hook Form + Zod. Zod schemas live in a shared package and are reused by the server |
| Server | Node.js, Express (REST API) |
| Database | MongoDB (Mongoose ODM) |
| Auth | Telegram bot OTP or email + password (bcrypt). JWT access and refresh tokens in httpOnly cookies |
| Telegram bot | grammY (or node-telegram-bot-api). Webhook in production, long polling in development |
| Image uploads | Multer + sharp, stored on the server disk under /uploads/products |
| Email | Nodemailer with Brevo SMTP, for email verification and password reset links |

## Users, roles and permissions

There are two roles, Admin and Staff. Anyone can sign up, with Telegram or with email + password. A new account stays **pending** and cannot log in until an Admin approves it. Approved sign-ups get the Staff role. The first Admin is created by a seed script.

| Action | Admin | Staff |
| --- | --- | --- |
| View Dashboard, Products, Categories, Suppliers, Stock Movements | Yes | Yes |
| Ship, receive, inline +/- adjust | Yes | Yes |
| View a product's stock history | Yes | Yes |
| Create and edit products | Yes | Yes |
| Archive and restore products and suppliers | Yes | No |
| View the Archived page (read-only for Staff) | Yes | Yes |
| Create and edit categories | Yes | Yes |
| Create and edit suppliers | Yes | Yes |
| Approve or reject users (rejecting an active user blocks them); change roles | Yes | No |
| Change Settings (low-stock threshold) | Yes | No |
| See and enter cost price; see received value and profit | Yes | No |

&#91;embedded content: account lifecycle · 3 states\]

A sign-up waits in Pending until an Admin acts on it. An Admin can move a user between Active and Rejected at any time, and the bot tells the user.

**Account states**

- `pending`: just signed up. Cannot log in. The user must verify their email before an Admin can approve the account.
- `active`: approved. Can log in with the assigned role.
- `rejected`: sign-up declined, or an active user blocked by an Admin. Cannot log in. An Admin can set the user back to `active`. Their movement history is kept.

An Admin cannot reject themselves or demote the last remaining Admin.

**Authentication**

There are two login methods, and either can be used to sign up. The other method can be linked later on the Profile page.

*Telegram OTP (deep link or QR code)*

1. The user clicks «Log in with Telegram» or «Sign up with Telegram». The server creates a one-time request token, valid for 5 minutes, and the page shows a `t.me/<bot>?start=<token>` link with a QR code of the same link.
2. The user opens the bot, which receives `/start <token>`. The bot stores the user's Telegram ID and chat ID on the request and replies with a 6-digit code.
3. The page polls the request every 2 seconds and shows the code input once the bot has replied.
4. The user enters the code. It is valid for 2 minutes, allows 5 wrong attempts, and can be resent after 60 seconds. Codes are stored hashed.
5. On success, an existing active user is logged in. For a sign-up, the user enters their name (prefilled from Telegram) and email, a pending account is created, a verification email is sent, and they see «Check your email to verify your account». Logging in with a Telegram account that has no user shows «No account is linked to this Telegram. Sign up?».

*Email + password*

- Sign up: name, email, password (at least 8 characters) and confirmation. This creates a pending account and sends a verification email.
- Log in: email + password.

*Email verification*

- Every sign-up, by Telegram or by email, sends a verification link to the given email through Nodemailer with Brevo SMTP.
- The link carries a one-time random token, stored hashed and valid for 24 hours. Opening it sets `emailVerified` and shows «Email verified. An Admin will review your account soon.»
- An Admin can approve a pending user only after the email is verified.
- A pending user who tries to log in before verifying sees «Verify your email first» with a «Resend verification email» button. A resend is allowed after 60 seconds and replaces the old token.
- The seeded first Admin is created already verified.

*Password reset (email only)*

- The user clicks «Forgot password?» and enters their email. The server emails a reset link through Nodemailer with Brevo SMTP.
- The link carries a one-time random token, stored hashed and valid for 30 minutes. Opening it shows a form for the new password and its confirmation. Using the token invalidates it.
- The response is always «If this email is registered, a link has been sent», so the form never reveals which emails exist.
- A Telegram-only user can use the same flow to set a password for the first time.
- Telegram OTP is not used for password reset.

*Linking and notices*

- **One account per person.** Every account has a name and an email. Each email and each Telegram account belongs to exactly one user. Signing up with an email or a Telegram account that is already registered is refused with «This email (or Telegram account) is already registered. Log in instead.»
- On the Profile page, an email user can link Telegram through the same deep-link flow, and a Telegram user can set a password through the reset email.
- When an Admin approves, rejects or re-activates a user, the bot sends that user a Telegram message if they have linked Telegram.

*Tokens and cookies*

- On login, the server sets two cookies with `Set-Cookie` response headers: `access_token` (JWT, 1 hour) and `refresh_token` (JWT, 30 days, `Path=/api/auth/refresh`). Both are `HttpOnly`, `Secure` in production (HTTPS) and `SameSite=Strict`. Tokens never appear in the response body or in localStorage.
- Tokens are stateless and not stored. When a request returns 401, the client calls `/api/auth/refresh` once, then retries the request.
- The auth middleware loads the user on every request and refuses anyone who is not `active`. That way blocking a user takes effect on their next request, even though tokens are not revoked.
- Logout clears both cookies.
- The React app and the API are served from the same domain, with the API under `/api` behind a reverse proxy. `SameSite=Strict` therefore protects against CSRF without a separate CSRF token.

## Global conventions

These rules apply to every page.

- **Language and layout:** all UI text is Persian, `dir="rtl"` on the root, and shadcn/ui components are configured for RTL. Use a Persian font such as Vazirmatn.
- **Numbers:** shown with Persian digits and thousands separators (for example ۱۲٬۵۰۰). Quantities are whole numbers for pcs and box and allow up to 2 decimals for kg. Inputs accept both Persian and Latin digits; the API always stores and returns Latin numbers.
- **Currency:** prices are whole Toman (integers, no decimals) and are displayed with the suffix «تومان».
- **Dates:** stored in UTC as ISO dates. They are displayed and picked in the Jalali calendar, for example ۱۴۰۵/۰۹/۰۲ ۱۴:۳۰.
- **Pagination:** server-side for every table. The default page size is 10, with options 10, 20 and 50. Search, filters and sort run in the API and are kept in the URL query string so a filtered view can be shared or reloaded.
- **Search:** case-insensitive and partial, with a 300 ms debounce.
- **Feedback:** toast messages for success and errors, a skeleton while loading, and an empty state with a call to action.
- **Archived items:** hidden from every list except the Archived page, including dropdowns, the Stock Movements filters and current-stock figures on the Dashboard. History (movement rows, income, received value, profit, movements chart, recent movements) still includes them.

**Stock status**

Status is derived from quantity and the single low-stock threshold `T` set on the Settings page (default 5). It is computed, not stored.

| Status | Rule | Badge colour |
| --- | --- | --- |
| Out of stock | quantity = 0 | Red |
| Low stock | 0 < quantity ≤ T | Amber |
| In stock | quantity > T | Green |

The product page's stock filter offers: All stock (default), In stock, Low stock, Out of stock.

## Data model

There are seven MongoDB collections: Category, Product, Supplier, StockMovement, User, Settings and OtpRequest. `_id` is the id in every schema, and Mongoose `timestamps` adds `createdAt` and `updatedAt`. Quantities use `Decimal128` so that kg amounts never pick up floating-point errors; the API returns them as plain numbers.

**Category**

| Field | Type | Rules |
| --- | --- | --- |
| title | String | Required, 2–50 characters, unique (case-insensitive), trimmed |
| description | String | Optional, up to 300 characters |
| createdAt / updatedAt | Date | Automatic |

**Product**

| Field | Type | Rules |
| --- | --- | --- |
| title | String | Required, 2–100 characters, unique among products, trimmed |
| sku | String | Required, unique (case-insensitive), 3–30 characters of Latin letters, digits and hyphens, stored uppercase. The New product form has a «Generate» button that fills a code such as PRD-000123 |
| description | String | Optional, up to 1000 characters |
| category | ObjectId → Category | Required |
| supplier | ObjectId → Supplier | Optional. The default supplier, prefilled on Receive |
| unit | Enum: `pcs`, `kg`, `box` | Required, default `pcs`. Shown as «عدد», «کیلوگرم» or «جعبه». Cannot be changed once the product has movements |
| price | Number (integer, Toman) | Required, ≥ 0. Selling price per unit (per kg for kg products) |
| costPrice | Number (integer, Toman) | ≥ 0, default 0. Admin-only. Set to the unit cost of each Receive an Admin records |
| quantity | Decimal128 | ≥ 0. Whole numbers for pcs and box, up to 2 decimals for kg. Changed only by the movement service, never by the edit form |
| imageUrl | String | Optional. Path of the uploaded image, for example `/uploads/products/<id>.webp` |
| isArchived | Boolean | Default false |
| archivedAt / archivedBy | Date / ObjectId → User | Set when archived, cleared on restore |
| createdBy | ObjectId → User | Set on create |
| createdAt / updatedAt | Date | Automatic |

**Supplier**

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required, 2–100 characters, unique (case-insensitive) |
| contactPerson | String | Optional, up to 100 characters |
| phone | String | Optional. Stored with Latin digits |
| email | String | Optional, valid email |
| address | String | Optional, up to 300 characters |
| notes | String | Optional, up to 1000 characters |
| isArchived / archivedAt / archivedBy | Boolean / Date / ObjectId → User | Same as products |
| createdBy | ObjectId → User | Set on create |
| createdAt / updatedAt | Date | Automatic |

**StockMovement** (append-only: never edited or deleted)

| Field | Type | Rules |
| --- | --- | --- |
| product | ObjectId → Product | Required |
| type | Enum: `initial`, `receive`, `ship`, `adjustment` | Required |
| change | Decimal128 | Signed and never 0. Positive for receive, negative for ship, either sign for adjustment. Same precision rules as the product's unit |
| quantityBefore / quantityAfter | Decimal128 | Snapshot at the time of the movement |
| unitPrice | Number (integer, Toman) | The product's selling price when the movement is recorded |
| unitCost | Number (integer, Toman) | On a receive, the cost an Admin enters (for Staff, the product's current cost). On other types, the product's cost price when recorded |
| supplier | ObjectId → Supplier | Receive only. Defaults to the product's supplier; any active supplier can be picked |
| customer | String | Ship only. Optional, up to 100 characters |
| description | String | Optional, up to 300 characters. Entered on Ship, Receive and in the inline adjustment popover |
| occurredAt | Date | Required. Defaults to now; can be backdated on ship and receive, but not set in the future |
| createdBy | ObjectId → User | Required. The user who recorded the movement, shown as «Created by» in every movement list |
| createdAt | Date | Automatic (when it was recorded) |

**User**

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required |
| email | String | Required, unique, lowercase. Asked at every sign-up, including Telegram |
| passwordHash | String | Optional. Set at email sign-up or through a reset link. bcrypt. Never returned by the API |
| telegramUserId | String | Optional, unique when set |
| telegramChatId | String | Set with telegramUserId. Used to send OTPs and notices |
| telegramUsername | String | Optional, display only |
| role | Enum: `admin`, `staff` | Default `staff` |
| status | Enum: `pending`, `active`, `rejected` | Default `pending` |
| approvedBy / approvedAt | ObjectId → User / Date | Set on approval |
| resetTokenHash / resetTokenExpiresAt | String / Date | Set when a reset link is sent (valid 30 minutes) and cleared when used. A new request replaces the old token |
| emailVerified | Boolean | Default false; true once the verification link is opened. Required before approval |
| verifyTokenHash / verifyTokenExpiresAt | String / Date | Set when a verification link is sent (valid 24 hours) and cleared when used |

Every user has a name and an email, and logs in with a password, a linked Telegram account, or both.

**Settings** (a single document)

| Field | Type | Rules |
| --- | --- | --- |
| lowStockThreshold | Number (integer) | Required, ≥ 0, default 5 |
| updatedBy | ObjectId → User | Set on change |
| lowStockAlerts | Boolean | Default true. Turns the Telegram low-stock alerts to Admins on or off |

**OtpRequest** (short-lived; deleted automatically)

| Field | Type | Rules |
| --- | --- | --- |
| purpose | Enum: `login`, `signup`, `link` | Required |
| tokenHash | String | SHA-256 of the random deep-link token (32 bytes, base64url) |
| user | ObjectId → User | Set for `link` (the logged-in user) and after a match for `login` / `reset` |
| telegramUserId / telegramChatId | String | Set when the bot receives `/start <token>` |
| codeHash | String | Hash of the 6-digit code |
| codeExpiresAt | Date | 2 minutes after the code is sent |
| attempts | Number | Wrong tries so far; at 5 the request is locked |
| sends | Number | Codes sent; no more after 6 (the first and 5 resends) |
| resendAvailableAt | Date | 60 seconds after the last send |
| consumedAt | Date | Set once the code is used; a request works only once |
| expiresAt | Date | 5 minutes after creation. A TTL index deletes the document |

**Indexes:** Product `{ title }` and `{ sku }` (both unique, case-insensitive collation), `{ category, isArchived }`, `{ supplier }`, `{ quantity }`, `{ price }`; Supplier `{ name }` (unique); StockMovement `{ product, occurredAt: -1 }`, `{ type, occurredAt: -1 }`, `{ supplier }`, `{ createdBy }`; Category `{ title }` (unique); User `{ email }` and `{ telegramUserId }` (unique, partial: only when set); OtpRequest `{ tokenHash }` (unique) and `{ expiresAt }` (TTL).

## Pages

The app has the five pages from the brief, plus Suppliers, Users, Settings, Profile, Login and Sign up. A sidebar on the right (RTL) links Dashboard, Products, Categories, Suppliers, Stock Movements and Archived; Admins also see Users (with a badge counting pending sign-ups) and Settings. Every table uses TanStack Table with server-side sorting and pagination, all data loads through TanStack Query, and every form uses React Hook Form + Zod with inline Persian error messages.

### Dashboard

- **Range selector** at the top: 7, 30 (default) or 90 days. It controls the movement cards and the movements chart.
- **KPI cards** (current state, not affected by the range):
  - Total products: the count of active products.
  - Total stock value: the sum of price × quantity, in Toman. Admins also see stock value at cost (costPrice × quantity).
  - Low stock: the count of low-stock products. Clicking it opens Products filtered to Low stock.
  - Out of stock: the count of out-of-stock products. Clicking it opens Products filtered to Out of stock.
- **Movement value cards** (for the selected range, each with the % change vs the previous range of the same length):
  - Income: the sum of units shipped × unitPrice, in Toman. Visible to everyone.
  - Received value (Admin only): the sum of units received × unitCost, in Toman.
  - Profit (Admin only): the sum of units shipped × (unitPrice − unitCost), in Toman.
- **Movements chart:** received and shipped per day, as two series, with a Units / Value (Toman) toggle.
- **Stock value by category:** a bar per category showing the sum of price × quantity, in Toman, for active products.
- **Needs restocking:** up to 10 low-stock and out-of-stock products, lowest quantity first. Each row shows image, title, SKU, quantity with unit, supplier and a status badge. A «View all» link opens Products filtered by status.
- **Recent movements:** the last 10 movements, showing date, product, type, change, value (Toman) and created by. A «View all» link opens Stock Movements.

### Products

**Header:** the page title, a «New product» button, a search box (matches title or SKU), a category filter (All categories or one category), a supplier filter and a stock-status filter (All stock, In stock, Low stock, Out of stock). Filters combine with AND.

**Table columns:** Image (40 px thumbnail or a placeholder icon), Title, SKU, Category, Supplier, Price (Toman), Cost price (Admin only), Quantity with its unit and inline − and + buttons, Status badge, Created at and Actions. Title, Quantity and Price are sortable, ascending or descending. The default sort is newest first.

**Row actions** (a «…» menu):

1. **Edit:** a modal with image, title, SKU, description, category, unit (locked once the product has movements), price, cost price (Admin only) and default supplier (a searchable select of active suppliers). Quantity is shown read-only with the hint «Use Adjust stock to change quantity».
2. **Adjust stock:** a modal with two tabs, Receive and Ship.
   - Receive: quantity, supplier (searchable select, prefilled with the product's default supplier), unit cost (Admin only, prefilled with the current cost price), date and an optional description.
   - Ship: quantity, customer (optional text), date and an optional description.
   - Quantity must be above 0: a whole number for pcs and box, up to 2 decimals for kg. The date uses a Jalali date-time picker, defaults to now and allows no future dates.
   - A live preview shows the result, for example «۱۲ → ۲۰». On Ship, quantity cannot exceed the current stock.
3. **Stock history:** a read-only modal with the product's movements, newest first, 10 per page. Columns are date, type badge, change (+/−), before → after, supplier or customer, description and created by.
4. **Archive** (Admin only): a confirm dialog. On confirm the product moves to Archived.

**New product modal** (Admin and Staff): image, title, SKU, description, category, unit, price, cost price (Admin only), default supplier and an initial quantity (default 0). An initial quantity above 0 creates an `initial` movement.

### Categories

- A responsive grid of cards. Each card shows title, description, the number of active products and the created date.
- Clicking a card opens Products filtered by that category.
- Admins and Staff see a «New category» button and an Edit button on each card. Both open a modal with title and description.
- Categories cannot be deleted or archived.

### Suppliers

- A table of active suppliers: name, contact person, phone, email, number of active products and created date. It has a search (name, phone or email), sorting by name and server-side pagination.
- «New supplier» and Edit open a modal with name, contact person, phone, email, address and notes (Admin and Staff).
- **Archive** (Admin only) asks for confirmation. Archived suppliers disappear from selects; products that still use one show an «Archived» tag next to the supplier name.
- Clicking a row opens Products filtered by that supplier.

### Stock Movements

- A global, read-only log of all movements, newest first (by `occurredAt`).
- Columns: date, product, category, type badge, change with unit, before → after, supplier or customer, value (Toman), description and created by.
- Filters: type (multi-select: Initial, Receive, Ship, Adjustment), product (searchable select), category, supplier, date range (Jalali) and created by. Filters combine with AND.
- Movements of archived products stay in the log, with an «Archived» tag next to the product name.

### Archived

- Open to Admins and Staff. Staff see it read-only.
- Two tabs:
  - **Products:** image, title, SKU, category, price, quantity, archived at and archived by, with a title and SKU search.
  - **Suppliers:** name, phone, archived at and archived by.
- Actions: **Restore** (Admin only, with a confirm dialog) and **Stock history** for products (the same read-only modal as on Products).
- Stock cannot be changed while a product is archived, and an archived supplier cannot be picked on a Receive.

### Users (Admin only)

- Tabs: Pending, Active, Rejected.
- Columns: name, email (with a Verified badge), Telegram username, role, status and sign-up date.
- Actions: Approve (as Staff by default, or as Admin; disabled until the email is verified), Reject, Change role, Block (Active → Rejected) and Re-activate (Rejected → Active). Each status change sends the user a Telegram notice if Telegram is linked.

### Settings (Admin only)

- The low-stock threshold (integer ≥ 0), an on/off switch for Telegram low-stock alerts, and a Save button. A change takes effect immediately everywhere.

### Login, Sign up and Profile

- **Login:** two tabs. **Telegram** shows the deep link and a QR code, then the 6-digit code input once the bot has replied, with a resend countdown. **Email** has email, password and a «Forgot password?» link. Pending and rejected users see a clear message explaining why they cannot log in; a pending user whose email is not verified also gets a «Resend verification email» button.
- **Sign up:** the same two tabs. The Telegram tab asks for name and email after the code is verified. The Email tab asks for name, email, password and confirmation. An email or Telegram account that is already registered is refused with a link to log in. Both end with «Check your email to verify your account».
- **Forgot password:** an email field and a Send button, then a confirmation message.
- **Reset password** (opened from the email link): new password and confirmation. An expired or used link shows an error with a button to request a new one.
- **Profile:** edit your name, see linked login methods, link Telegram, and change your password (or set one through the reset email).
- **Verify email** (opened from the email link): a success message, or for an expired or used link, an error with a button to send a new one.

## Business rules

Quantity is a cached total: it changes only through the movement service, and it never goes below 0.

**Quantity integrity**

- One service function, `applyMovement(productId, type, change, meta)`, is the only code that writes `quantity`. Create-product, ship, receive and inline adjust all call it.
- It updates the product atomically, then inserts the movement. There are no transactions (standalone MongoDB): if the movement insert fails, the quantity change is undone with the opposite update.
- The decrement is atomic and conditional: `findOneAndUpdate({ _id, isArchived: false, quantity: { $gte: -change } }, { $inc: { quantity: change } })`. If no document matches, the API returns `409 INSUFFICIENT_STOCK` (or `409 PRODUCT_ARCHIVED`), so two users shipping at once cannot push stock below 0.
- Movements are append-only. A mistake is corrected with a new, opposite adjustment, never by editing or deleting the old movement.
- The Edit form and `PATCH /products/:id` reject a `quantity` field.

**Ship and receive**

- Quantity must be above 0: a whole number for pcs and box, up to 2 decimals for kg. Ship is blocked when quantity > current stock, both in the modal and in the API.
- **Receive by an Admin:** the entered unit cost is saved on the movement, and the product's cost price is updated to it (latest cost).
- **Receive by Staff:** the movement uses the product's current cost price, which stays unchanged.
- **Ship:** the movement saves the product's current price and cost price, so the profit of that sale is fixed when it is recorded.
- `occurredAt` can be backdated but not set in the future. `quantityBefore` and `quantityAfter` record the stock at the time of recording, not at the backdated time.

**Inline +/- on the product table**

1. Clicking + or − opens a small popover anchored to the quantity cell. Each click changes the pending net change by 1 (pcs, box) or 0.5 (kg).
2. The popover shows the net change and the result (for example «+۳ → ۱۵»), its own + and − buttons, an optional description (up to 300 characters) and Save / Cancel buttons.
3. Save sends one `adjustment` movement with the net change and description. The table updates optimistically through TanStack Query; if the request fails, the row goes back to the server value and an error toast appears. Save is disabled while the net change is 0.
4. Cancel, Esc or clicking outside the popover discards the pending change.
5. − is disabled when the result would drop below 0.

**Archive and restore**

- Products and suppliers can be archived; categories cannot. Archiving sets `isArchived`, `archivedAt` and `archivedBy`; restoring clears them. Nothing is ever hard-deleted.
- A product with stock above 0 can be archived; the confirm dialog warns «This product still has N units in stock».
- Archived products are excluded from Products, current-stock Dashboard figures, category and supplier product counts and selection lists. They keep their quantity and history, and their past movements still count in income, received value and profit.
- An archived supplier stays linked to its products and past movements but cannot be picked for new receives or as a default supplier.

**Uniqueness**

Product titles, SKUs, supplier names and category titles are unique (case-insensitive). Archived products still reserve their title and SKU, so restoring a product never creates a duplicate.

**Movement value and income**

- Every movement stores `unitPrice` and `unitCost`, so a later change to price or cost never rewrites past figures.
- **Income** for a period is the sum of |change| × unitPrice over `ship` movements whose `occurredAt` falls in it.
- **Received value** is the sum of change × unitCost over `receive` movements in the period.
- **Profit** is the sum of |change| × (unitPrice − unitCost) over `ship` movements in the period.
- `adjustment` and `initial` movements are excluded from all three figures.
- Cost price, received value and profit are Admin-only: the API leaves `costPrice` and `unitCost` out of every response sent to Staff.

**Product images**

- Optional. Accepts jpg, png or webp up to 2 MB. The server resizes it to at most 800 px wide and saves it as webp, named by product id.
- Uploading a new image replaces the old file. Removing the image clears `imageUrl` and deletes the file. Archived products keep their image.

**Units**

- `unit` decides the quantity precision: whole numbers for pcs and box, up to 2 decimals for kg. Prices and costs are per unit (per kg for kg products).
- The unit is locked once a product has movements, because changing it would change what past quantities mean.

**Low-stock alerts**

- When a movement takes a product from In stock to Low stock, or to Out of stock, the bot messages every active Admin who has linked Telegram. The message gives the product title, SKU, new quantity with unit, the status, and who made the movement.
- An alert is sent only when the status crosses into Low or Out, so further movements while a product stays low don't repeat it. Going from Low to Out sends one more alert.
- Alerts are sent after the movement is saved. A failed Telegram send is logged and never blocks or rolls back the movement.
- Admins can switch alerts off on the Settings page.

## API endpoints

All routes are under `/api` and use JSON, except product create and edit, which use multipart/form-data. Every route except the public auth routes and the Telegram webhook needs a valid `access_token` cookie from an `active` user. In the Role column, «Any» means any active user. List endpoints take `page`, `limit`, `sort` (for example `-quantity`) and filter params, and return `{ items, page, limit, total, totalPages }`. Request bodies are validated with the shared Zod schemas.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | /auth/telegram/start | Public (`link`: Any) | Body `{ purpose: login \| signup \| link }`. Creates an OtpRequest and returns `{ requestId, deepLink }`; the client draws the QR code |
| GET | /auth/telegram/:requestId | Public | Polling status: `waiting`, `code_sent`, `expired` or `locked` |
| POST | /auth/telegram/:requestId/resend | Public | Send a new code (after 60 seconds) |
| POST | /auth/telegram/verify | Public | `{ requestId, code, name?,` email? }. Login sets the cookies; signup (name and email required) creates a pending user; link attaches Telegram to the current user |
| POST | /auth/password/forgot | Public | { email }. Emails a reset link if the email is registered; always returns the same response |
| POST | /auth/password/reset | Public | { token, newPassword }. Sets the password and invalidates the token |
| POST | /auth/email/verify | Public | { token }. Marks the email as verified |
| POST | /auth/email/resend | Public | { email }. Sends a new verification link to an unverified pending user (after 60 seconds); always returns the same response |
| POST | /telegram/webhook | Telegram | Bot updates. Checks the `X-Telegram-Bot-Api-Secret-Token` header |
| POST | /auth/signup | Public | Email sign-up; creates a pending user |
| POST | /auth/login | Public | Email + password; sets the cookies |
| POST | /auth/refresh | Refresh cookie | Issues new access and refresh cookies |
| POST | /auth/logout | Any | Clears both cookies |
| GET | /auth/me | Any | Current user |
| PATCH | /profile | Any | Edit name, add email + password, change password |
| GET | /products | Any | List with `search` (title or SKU), `category`, `supplier`, `stockStatus`, `sort`; active products only |
| POST | /products | Any | Create, with an optional image and `initialQuantity`. `costPrice` is accepted from Admins only |
| GET | /products/:id | Any | Details |
| PATCH | /products/:id | Any | Edit any field except quantity. `unit` is locked once movements exist; `costPrice` is Admin-only |
| DELETE | /products/:id/image | Any | Remove the product image |
| POST | /products/:id/movements | Any | Body `{ type, quantity or change, supplier?, unitCost? (Admin), customer?, description?, occurredAt? }` |
| GET | /products/:id/movements | Any | That product's stock history |
| POST | /products/:id/archive | Admin | Archive |
| POST | /products/:id/restore | Admin | Restore |
| GET | /products/archived | Any | Archived products, with `search` |
| GET | /suppliers | Any | Active suppliers, with `search` and `sort` |
| POST | /suppliers | Any | Create |
| PATCH | /suppliers/:id | Any | Edit |
| POST | /suppliers/:id/archive | Admin | Archive |
| POST | /suppliers/:id/restore | Admin | Restore |
| GET | /suppliers/archived | Any | Archived suppliers |
| GET | /categories | Any | List with active product counts |
| POST | /categories | Any | Create |
| PATCH | /categories/:id | Any | Edit |
| GET | /movements | Any | Global log with `type`, `product`, `category`, `supplier`, `from`, `to`, `createdBy` |
| GET | /dashboard/kpis | Any | Total products, stock value (plus value at cost for Admins), low-stock and out-of-stock counts |
| GET | /dashboard/movement-summary?days=30 | Any | Income for the range and the previous range; received value and profit for Admins only |
| GET | /dashboard/movements-chart?days=30 | Any | Daily received and shipped, with metric=units or metric=value (Toman) |
| GET | /dashboard/stock-value | Any | Value per category |
| GET | /dashboard/restock?limit=10 | Any | Low-stock and out-of-stock products |
| GET | /users?status= | Admin | List users by status |
| PATCH | /users/:id | Admin | Approve (only after email verification), reject, block, re-activate, change role; sends a Telegram notice |
| GET | /settings | Any | Read the settings |
| PATCH | /settings | Admin | Change the threshold and the low-stock alerts switch |

**Errors** use the shape `{ error: { code, message, fields? } }`. Messages are in Persian; codes are in English for the client to switch on.

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_IMAGE`, `OTP_INVALID`, `RESET_TOKEN_INVALID`, `VERIFY_TOKEN_INVALID` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN`, `ACCOUNT_PENDING`, `ACCOUNT_REJECTED`, `EMAIL_NOT_VERIFIED` |
| 404 | `NOT_FOUND`, `TELEGRAM_NOT_LINKED` |
| 409 | `DUPLICATE_TITLE`, `DUPLICATE_SKU`, `DUPLICATE_NAME`, `DUPLICATE_EMAIL`, `TELEGRAM_ALREADY_LINKED`, `INSUFFICIENT_STOCK`, `PRODUCT_ARCHIVED`, `SUPPLIER_ARCHIVED`, `UNIT_LOCKED` |
| 410 | `OTP_EXPIRED` |
| 429 | `OTP_LOCKED`, `RATE_LIMITED` |

## Non-functional requirements

- **Security:**
  - Passwords are hashed with bcrypt (cost 10 or higher).
  - Access and refresh tokens use separate secrets from `.env`, and so do the bot token and the Brevo SMTP credentials.
  - Cookies are `HttpOnly`, `Secure` in production and `SameSite=Strict`.
  - Role checks run on the server for every route, and `costPrice` and `unitCost` are stripped from responses sent to Staff.
  - Login, signup, OTP start, resend, verify, forgot-password and resend-verification are rate-limited per IP.
  - The Telegram webhook checks its secret-token header.
  - Helmet sets security headers.
- **Data fetching:** TanStack Query with one key per resource. After every movement, the products, movements and dashboard queries are invalidated.
- **Performance:** list endpoints respond in under 300 ms with 10,000 products and 100,000 movements, using the indexes in the data model.
- **Accessibility:** keyboard-usable modals, popovers and menus (shadcn/Radix defaults), visible focus, and status badges that show text as well as colour.
- **Responsive:** usable at 360 px wide or more. On mobile, tables scroll horizontally and the sidebar collapses into a drawer.
- **Routing note:** declare `/products/archived` and `/suppliers/archived` before the `/:id` routes in Express.

## Assumptions made in this PRD

- Income is shipped units × the selling price at the time of shipping. Profit uses the latest cost price, not a weighted average.
- When Staff record a Receive, the product's current cost price is used without being shown to them.
- Telegram OTP needs the user to open the bot through the deep link; there is no SMS fallback.
- A rejected user can be re-activated by an Admin at any time.
- The Telegram bot runs inside the Express server process.
- A product created with stock gets an `initial` movement, so the history starts from its first unit.

## Open questions

None right now. Every earlier question has been answered and folded into the sections above.

## Milestones

1. **Setup:** monorepo with `client`, `server` and `shared` (Zod schemas). The client uses Vite + React + Tailwind + shadcn (RTL, Vazirmatn), TanStack Query and Table, React Hook Form and Jalali date utilities. The server uses Express + Mongoose (standalone MongoDB, no transactions). Add lint and `.env` examples.
2. **Auth and users:** Telegram bot (grammY), OTP requests with deep link and QR code, email + password, email verification through Nodemailer with Brevo SMTP, cookies and refresh, role guard, admin seed script, Users page and Profile.
3. **Categories and Suppliers:** APIs, the card grid and the suppliers table.
4. **Products:** CRUD with SKU, unit, supplier, cost price and image upload; list with search, filters, sort and pagination.
5. **Movements:** `applyMovement` with an atomic update, compensation on failure and Decimal128, Ship/Receive modal with cost, the inline adjustment popover, the stock history modal and the Stock Movements page.
6. **Archive:** archive and restore for products and suppliers, and the Archived page.
7. **Dashboard and Settings:** KPI cards, income, received value and profit cards, charts, restock list, recent movements, threshold setting and Telegram low-stock alerts.
8. **Polish:** empty and loading states, error toasts, responsive checks.
9. **Password reset (later):** the Forgot password and Reset password pages and the reset token on User, reusing the email setup from step 2.
