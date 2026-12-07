# T00 — Foundations

Status: done · Sub-PRD: [00-foundations](../prds/00-foundations.md) (all of it; the **Shared contract** sections of 01–07) · Depends on: — · Branch: `feat/00-foundations`

## Goal

A working monorepo with the full API contract in `shared/`, a server and client that boot, the and seed runner. No feature logic.

## Shared contract

Writes all of `shared/`: enums, error codes with HTTP status map, common schemas (`objectId`, pagination, `paginated()`, `quantity(unit)`, `toman`, Persian→Latin digit preprocess), and every per-feature schema listed in sub-PRDs 01–07 (one file per feature in `shared/src/schemas/`).

## Slices

1. **Workspaces and tooling**
   - Root `package.json` with workspaces `@inv/shared`, `@inv/server`, `@inv/client`; scripts `dev`, `lint`.
   - ESLint + Prettier; local MongoDB service (standalone).
2. **Shared contract** (already done, in `shared/src/`): enums, errors, common helpers and every feature schema as TypeScript source with `z.infer` types. Review it and record any change under **Contract changes**.
3. **Server skeleton**
   - `tsconfig.json` (strict), `tsx watch` dev, `tsup` build (bundles `@inv/shared`, which ships as `.ts` source).
   - `config/env.ts` (Zod), `lib/db.ts` (connect / disconnect; no transactions), `lib/logger.ts`, `errors/app-error.ts`, `errors/messages.fa.ts`, `middleware/validate.ts`, `middleware/error-handler.ts`.
   - `app.ts` with Helmet, cookie-parser, JSON; `GET /api/health`.
4. **Seed runner**
   - `src/seed/run.ts`: registry of seeders (empty for now), flags `--reset`, `--only=<name>`, `--size=<normal|large>`.
   - Production guard; stubs for Telegram and mail while seeding; fixed-seed random helper; `src/seed/data/` folder.
   - Script `seed` in `server/package.json`; `SEED_USER_PASSWORD` in `.env.example` and the env schema.
5. **Client shell**
   - Vite + React + TypeScript (strict), Tailwind, shadcn/ui (`"tsx": true`), `@/` alias in `tsconfig.json` and `vite.config.ts`, Vazirmatn, `dir="rtl"`.
   - `app/providers.tsx`, `app/router.tsx` with an empty route for every page, `app/layout/` (right sidebar, header, mobile drawer).
   - `lib/api-client.ts` (no refresh yet; that is 01), `lib/query-keys.ts`, `lib/format.ts`, `lib/url-state.ts`, `lib/messages.fa.ts`.
   - Shared components: `DataTable`, `PageHeader`, `ConfirmDialog`, `StatusBadge`, `MoneyText`, `QuantityText`, `JalaliDatePicker`, `EmptyState`.
   - Vite proxy for `/api` and `/uploads`.
## Seed data

Runner only. `npm run seed -w @inv/server -- --reset` connects, drops the dev database, runs zero seeders, and exits 0.

## Out of scope

Auth, every feature endpoint and page body.

## Acceptance

- [x] `npm install` at the root installs all three workspaces; `npm run dev` starts client (:5173) and server (:4000); `npm run lint` and `npm run typecheck` pass.
- [x] The server connects to the local MongoDB service; Vite proxies `/api` and `/uploads`.
- [x] `shared` exports every enum, error code and schema listed in sub-PRDs 01–07 as TypeScript source; its typecheck passes.
- [x] Server and client have strict `tsconfig.json`; `npm run typecheck` passes in every workspace.
- [x] `GET /api/health` returns `{ ok: true }`; env is validated at startup.
- [x] Client renders the RTL shell with Vazirmatn, Persian digits and an empty route for every page.
- [x] Seed runner works with `--reset`, refuses in production; `SEED_USER_PASSWORD` documented.
- [x] `.env.example` files list every variable; `.gitignore` covers `.env`, `server/uploads/`, `.claude/settings.local.json`.

## Decisions

- **Local MongoDB, no Docker.** Development uses the installed MongoDB 8.0 service (Compass as the GUI). There is no `docker-compose.yml`.
- **No transactions, no replica set** (owner's call). `applyMovement` (task 04) keeps quantity = sum of movements with a conditional atomic `$inc` first, then the movement insert, and the opposite `$inc` if that insert fails. Sub-PRD 04, task 04, `server/CLAUDE.md` and the PRD are updated to match.
- **All project dependencies installed now**, including later features' (grammY, nodemailer, multer, sharp, bcrypt, jsonwebtoken, express-rate-limit, recharts), so later tasks use these and don't pick alternatives.
- **Versions:** React 19, Vite 7 (so `@vitejs/plugin-react@5`; v6 needs Vite 8), Tailwind v4, React Router 7 (library mode), Express 5, Mongoose 8, ESLint 9 flat config, TanStack Table **8** (v9 has a new API), react-day-picker **9** (v10 moved the Persian calendar to a separate add-on).
- **axios is the HTTP client** (`client/src/lib/api-client.ts`): one instance with `withCredentials`, errors mapped to `ApiError` in a response interceptor; task 01 adds the 401 refresh interceptor there.
- **Jalali picker:** the shadcn `Calendar` uses `DayPicker` from `react-day-picker/persian`; `JalaliDatePicker` wraps it in a Popover. Sonner's theme is fixed to light (no `next-themes`).
- **No tests** (owner's call): the project has no test files, test tooling or mocks, and later tasks add none.
- **Env:** `.env` is loaded with Node's `--env-file-if-exists` (Node ≥ 22.9), not dotenv. Variables for later tasks are optional in the env schema until their task makes them required.
- **Outbound switch:** `server/src/lib/outbound.ts` (`suppressOutbound()`) is set by the seed runner; `lib/telegram.ts` and `lib/mailer.ts` (task 01) must check it.
- **Express middleware errors** (404 from `express.static`, 413 body too large) map to `NOT_FOUND` / `VALIDATION_ERROR` instead of 500.
- **Client routes:** every page is a `PlaceholderPage` in `app/router.tsx`; the sidebar lists all items until `useMe()` (task 01) hides Admin-only ones.

## Contract changes

None. Only style changes in `shared/`: a type-only `zod` import in `schemas/archive.ts` (lint rule) and Prettier formatting.
