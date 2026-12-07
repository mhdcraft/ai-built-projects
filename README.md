# Inventory Manager

**English** · [فارسی](README.fa.md)

A Persian (RTL) product inventory manager for small teams. Every change to a quantity is recorded as a stock movement, so the history always explains the current count. Prices are in Toman, dates follow the Jalali calendar, and numbers are shown in Persian digits.

![Dashboard](docs/images/dashboard.png)

<details>
<summary>Dark mode</summary>

![Dashboard in dark mode](docs/images/dashboard-dark.png)

</details>

## Features

- **Dashboard:** stock value, low-stock and out-of-stock alerts, a restock list, sales revenue, received value and profit for 7, 30 or 90 days, daily in/out chart, stock value by category, and the latest movements.
- **Products:** search, filters, server-side sorting and pagination, product images, and a per-product stock history.
- **Stock movements:** ship, receive and inline +/- adjustments in two clicks or fewer. Movements are append-only, and the quantity is only ever changed through them.
- **Low-stock alerts:** a configurable threshold, with alerts in the app and through the Telegram bot.
- **Categories and suppliers:** full management, with archive and restore. Nothing is ever hard-deleted.
- **Users and roles:** Admin and Staff. Sign-ups stay pending until an Admin approves them.
- **Login:** Telegram OTP (deep link or QR code) or email + password, with email verification and password reset.
- **Persian UI:** right-to-left layout, Vazirmatn font, light and dark themes, and card layouts for lists on phones.

## Roles

| Action | Admin | Staff |
| --- | :---: | :---: |
| View dashboard, products, categories, suppliers and movements | ✅ | ✅ |
| Ship, receive and adjust stock | ✅ | ✅ |
| Create and edit products, categories and suppliers | ✅ | ✅ |
| Archive and restore products and suppliers | ✅ | ❌ |
| Approve, reject and change the role of users | ✅ | ❌ |
| Change settings (low-stock threshold) | ✅ | ❌ |
| See cost price, received value and profit | ✅ | ❌ |

Admin-only data is removed from server responses for Staff, not just hidden in the UI.

## Tech stack

| Layer | Choice |
| --- | --- |
| Client | React, Vite, Tailwind CSS, shadcn/ui, TanStack Query and Table, React Hook Form + Zod |
| Server | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Auth | JWT access and refresh tokens in httpOnly cookies, bcrypt, Telegram OTP |
| Telegram bot | grammY (long polling in development, webhook in production) |
| Images | Multer + sharp, stored on disk under `/uploads/products` |
| Email | Nodemailer with Brevo SMTP |
| Language | TypeScript (strict) everywhere |

## Project structure

An npm workspaces monorepo:

```
shared/   Zod schemas, enums and error codes: the API contract (@inv/shared)
server/   Express API, Telegram bot and mailer (@inv/server)
client/   React app (@inv/client)
doc/      PRD, sub-PRDs per feature, and task files
docs/     Images and agent docs
```

`shared/` has no build step: the client and the server import its `.ts` source directly, and types come from `z.infer`.

## Getting started

### Requirements

- Node.js 22.9 or later
- MongoDB running locally (for example the MongoDB service, with Compass as the GUI)
- A Telegram bot token from [@BotFather](https://t.me/BotFather)

### Setup

```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
```

In `server/.env`, set at least:

- `MONGO_URI`, for example `mongodb://127.0.0.1:27017/inventory`
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (at least 32 characters each)
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME`

With `MAIL_DRIVER=console` (the default) emails are not sent; each one is saved as an HTML file in `server/sent-emails/`.

### Seed data and run

```bash
npm run seed -w @inv/server -- --reset   # demo data for every feature
npm run dev                              # client on :5173, server on :4000
```

Open http://localhost:5173. The seeded accounts use the password in `SEED_USER_PASSWORD` (default `Password123!`):

| Email | Role |
| --- | --- |
| `admin@example.test` | Admin |
| `staff1@example.test` | Staff |

For a real installation, create the first Admin from `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` instead:

```bash
npm run seed:admin -w @inv/server
```

## Commands

Run from the repo root:

| Command | What it does |
| --- | --- |
| `npm run dev` | Client and server together, with reload |
| `npm run dev -w @inv/server` | One workspace only |
| `npm run build` | Build every workspace |
| `npm run lint` | ESLint and Prettier check |
| `npm run typecheck` | `tsc --noEmit` in every workspace |
| `npm run seed -w @inv/server -- --reset` | Reset and reseed the demo data |
| `npm run seed:admin -w @inv/server` | Create the first Admin |

## Production notes

- Vite proxies `/api` and `/uploads` to the server in development. In production, put the client build and the API behind one reverse proxy on the same origin, so the auth cookies stay first-party.
- Set `TELEGRAM_MODE=webhook` with a `TELEGRAM_WEBHOOK_SECRET`, then register the webhook once (see `server/.env.example`).
- Set `MAIL_DRIVER=smtp` and the SMTP variables.
- Product images live on the server disk, so the host needs persistent storage.

## Documentation

- [Full PRD](doc/PRD.md)
- [Sub-PRDs, one per feature](doc/prds/README.md)
- [Task files and status](doc/tasks/README.md)
- [Glossary](GLOSSARY.md)
- Conventions for contributors and agents: [CLAUDE.md](CLAUDE.md), [client/CLAUDE.md](client/CLAUDE.md), [server/CLAUDE.md](server/CLAUDE.md)
