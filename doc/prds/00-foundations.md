# 00 — Foundations

Everything every other sub-PRD relies on: product summary, stack, conventions, the API contract format, roles, and non-functional requirements. Phase 00 (task T00) builds the monorepo, the full `shared/` contract and the app shells. No feature logic is built here.

## Product summary

A web app where a small team keeps product stock accurate. Every quantity change is recorded as a stock movement, so the history always explains the current count. The UI is Persian (RTL), with prices in Toman and dates in the Jalali calendar.

**Goals**

- Each product's quantity always equals the sum of its recorded movements.
- Staff can find a product, then ship, receive or adjust its stock in two clicks or fewer.
- Low-stock and out-of-stock products are easy to see on the Dashboard and in the product filters.
- Admins control who has access (sign-up with approval) and what each role can do.

**Non-goals (v1):** multiple warehouses; purchase orders, invoices and customer records (the customer on a ship is free text); barcode scanning; product variants; CSV import or export; permanently deleting anything.

## Tech stack

| Layer | Choice |
| --- | --- |
| Language | Server: TypeScript (strict). Client: plain JavaScript (`.jsx`/`.js`), no TypeScript. Shared: plain JavaScript ES modules, with generated `.d.ts` files for the server |
| Monorepo | npm workspaces: `client`, `server`, `shared` |
| Client | React + Vite, Tailwind CSS, shadcn/ui (RTL), React Router |
| Server state | TanStack Query |
| Tables | TanStack Table (server-side sorting and pagination) with shadcn table styling |
| Forms | React Hook Form + Zod (`@hookform/resolvers/zod`), using schemas from `shared` |
| Server | Node.js, Express 5 (REST under `/api`) |
| Database | MongoDB with Mongoose, running as a replica set (transactions) |
| Auth | Telegram bot OTP or email + password (bcrypt); JWT access and refresh tokens in httpOnly cookies |
| Telegram bot | grammY. Webhook in production, long polling in development |
| Email | Nodemailer with Brevo SMTP |
| Images | Multer + sharp, stored on disk under `server/uploads/products` |
| Tests | Vitest everywhere; Supertest and mongodb-memory-server (replica set) on the server; React Testing Library and MSW on the client |

## Monorepo layout

```
inventory-manager/
├── CLAUDE.md
├── package.json            # npm workspaces + root scripts
├── doc/
│   ├── PRD.md              # full PRD (reference)
│   ├── prds/                # these sub-PRDs
│   └── tasks/              # one task file per feature
├── shared/src/
│   ├── enums.js            # roles, statuses, units, movement types, stock status
│   ├── errors.js           # error codes + HTTP status map
│   ├── schemas/            # one file per feature: auth, user, category, supplier,
│   │                       # product, movement, settings, dashboard, common
│   └── index.js
├── server/                 # see server/CLAUDE.md
└── client/                 # see client/CLAUDE.md
```

## Shared contract (built in T00)

`shared/` is the single source of truth for the API. It contains:

- **Enums:** `Role` (`admin`, `staff`), `UserStatus` (`pending`, `active`, `rejected`), `Unit` (`pcs`, `kg`, `box`), `MovementType` (`initial`, `receive`, `ship`, `adjustment`), `StockStatus` (`in_stock`, `low_stock`, `out_of_stock`), `OtpPurpose` (`login`, `signup`, `link`).
- **Error codes:** the full table below, with each code's HTTP status.
- **Common schemas:** `objectId`, `pagination` query (`page`, `limit` ∈ {10, 20, 50}, `sort`), `paginated(itemSchema)` response, `quantity(unit)` refinement (whole for pcs/box, ≤ 2 decimals for kg), `toman` (integer ≥ 0), `persianDigits → latin` preprocess.
- **Per-feature schemas:** request bodies, query params and response DTOs listed in each sub-PRD's **Shared contract** section.
- **MSW test setup** (in `client/src/mocks`): the server and helpers used by client tests. Each feature task adds the handlers for its own endpoints.
- **Seed runner** (in `server/src/seed`): `npm run seed -w @inv/server` with `--reset` and `--only=<name>`. Each feature task adds its own seeder (see `server/CLAUDE.md`).

## Global conventions

- **Language and layout:** all UI text is Persian; `dir="rtl"` on `<html>`; shadcn/ui configured for RTL; Vazirmatn font.
- **Numbers:** shown with Persian digits and thousands separators (for example ۱۲٬۵۰۰). Inputs accept Persian and Latin digits. The API always stores and returns Latin numbers.
- **Quantities:** whole numbers for pcs and box, up to 2 decimals for kg. Stored as `Decimal128`, returned by the API as plain numbers.
- **Currency:** whole Toman (integers), displayed with the suffix «تومان».
- **Dates:** stored in UTC as ISO strings. Displayed and picked in the Jalali calendar, for example ۱۴۰۵/۰۹/۰۲ ۱۴:۳۰.
- **Pagination:** server-side for every table. Default page size 10 (options 10, 20, 50). Search, filters and sort run in the API and are mirrored in the URL query string.
- **Search:** case-insensitive and partial, with a 300 ms debounce.
- **Feedback:** toasts for success and errors, skeletons while loading, an empty state with a call to action.
- **Archived items:** hidden everywhere except the Archived page, including dropdowns, Dashboard figures and Stock Movements filters.

**Stock status** is derived from quantity and the low-stock threshold `T` (Settings, default 5). It is computed, never stored.

| Status | Rule | Badge |
| --- | --- | --- |
| Out of stock | quantity = 0 | Red |
| Low stock | 0 < quantity ≤ T | Amber |
| In stock | quantity > T | Green |

## Roles and permissions

| Action | Admin | Staff |
| --- | --- | --- |
| View Dashboard, Products, Categories, Suppliers, Stock Movements | Yes | Yes |
| Ship, receive, inline +/− adjust; view stock history | Yes | Yes |
| Create and edit products, categories, suppliers | Yes | Yes |
| Archive and restore products and suppliers | Yes | No |
| View the Archived page | Yes | Read-only |
| Approve, reject, block, re-activate users; change roles | Yes | No |
| Change Settings | Yes | No |
| See and enter cost price; see received value and profit | Yes | No |

## API conventions

- All routes are under `/api` and use JSON, except product create and edit (multipart/form-data).
- Every route except the public auth routes and the Telegram webhook needs a valid `access_token` cookie from an `active` user.
- List endpoints take `page`, `limit`, `sort` (for example `-quantity`) and filters, and return `{ items, page, limit, total, totalPages }`.
- Request bodies and queries are validated with the shared Zod schemas.
- Fields Staff may not see (`costPrice`, `unitCost`, received value, profit, stock value at cost) are left out of the response, not sent as `null`.

**Error shape:** `{ error: { code, message, fields? } }`. `message` is Persian; `code` is English for the client to switch on; `fields` maps field names to Persian messages for form errors.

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

- **Security:** bcrypt cost ≥ 10; separate secrets in `.env` for access tokens, refresh tokens, the bot token, the webhook secret and Brevo SMTP; cookies `HttpOnly`, `Secure` in production, `SameSite=Strict`; role checks on the server for every route; Helmet; rate limits on public auth routes.
- **Data fetching:** TanStack Query with one key factory per resource. After every movement, products, movements and dashboard queries are invalidated.
- **Performance:** list endpoints respond in under 300 ms with 10,000 products and 100,000 movements.
- **Accessibility:** keyboard-usable modals, popovers and menus; visible focus; status badges show text, not only colour.
- **Responsive:** usable from 360 px wide. Tables scroll horizontally on mobile; the sidebar becomes a drawer.
- **Hosting:** app and API on the same domain, API under `/api` behind a reverse proxy (Vite proxy in development).

## Assumptions

- Income is shipped units × selling price at ship time. Profit uses the latest cost price, not a weighted average.
- The Telegram bot runs inside the Express process.
- There is no SMS fallback for OTP.

## T00 acceptance

- [ ] Workspaces are named `@inv/shared`, `@inv/server`, `@inv/client`. `npm install` at the root installs all three; `npm run dev` starts client (:5173) and server (:4000); `npm test`, `npm run lint` and `npm run typecheck -w @inv/server` pass.
- [ ] `docker-compose.yml` starts MongoDB as a single-node replica set (`rs0`); Vite proxies `/api` and `/uploads` to the server.
- [ ] `shared` exports every enum, error code and schema listed in sub-PRDs 01–07 as plain `.js` ES modules (no build step; `"exports": "./src/index.js"`). `npm run types -w @inv/shared` runs `tsc --allowJs --declaration --emitDeclarationOnly` into `shared/types/`, and `"types"` in its `package.json` points there, so `z.infer<typeof productDto>` works in the server.
- [ ] Server has `tsconfig.json` (strict), `tsx watch` for dev and `tsc` build to `dist/`. Client has `jsconfig.json` only (no `tsconfig.json`).
- [ ] Server boots, connects to MongoDB (replica set), and `GET /api/health` returns `{ ok: true }`. Env is validated with Zod at startup.
- [ ] Client renders an RTL shell (sidebar, header, empty routes for every page) with Vazirmatn and Persian digits.
- [ ] MSW is set up for client tests (`renderWithProviders` + a test server with no handlers yet).
- [ ] `npm run seed -w @inv/server -- --reset` runs with an empty seeder list, refuses to run when `NODE_ENV=production`, and `SEED_USER_PASSWORD` is in `server/.env.example`.
- [ ] `.env.example` files list every variable; `.gitignore` covers `.env`, `uploads/` `server/uploads/` and `.claude/settings.local.json`.
