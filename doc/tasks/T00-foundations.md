# T00 — Foundations

Status: todo · Sub-PRD: [00-foundations](../prds/00-foundations.md) (all of it; the **Shared contract** sections of 01–07) · Depends on: — · Branch: `feat/00-foundations`

## Goal

A working monorepo with the full API contract in `shared/`, a server and client that boot, the seed runner, and test setup on both sides. No feature logic.

## Shared contract

Writes all of `shared/`: enums, error codes with HTTP status map, common schemas (`objectId`, pagination, `paginated()`, `quantity(unit)`, `toman`, Persian→Latin digit preprocess), and every per-feature schema listed in sub-PRDs 01–07 (one file per feature in `shared/src/schemas/`).

## Slices

1. **Workspaces and tooling**
   - Root `package.json` with workspaces `@inv/shared`, `@inv/server`, `@inv/client`; scripts `dev`, `test`, `lint`.
   - ESLint + Prettier; `docker-compose.yml` with MongoDB single-node replica set `rs0`.
2. **Shared contract**
   - `enums.js`, `errors.js`, `schemas/common.js`, then `schemas/<feature>.js` for auth, user, category, supplier, settings, product, movement, archive, dashboard.
   - `"exports": "./src/index.js"`; `npm run types` emits `.d.ts` into `shared/types/`.
   - Unit tests for the common refinements (kg precision, digit conversion, toman).
3. **Server skeleton**
   - `tsconfig.json` (strict), `tsx watch` dev, `tsc` build.
   - `config/env.ts` (Zod), `lib/db.ts` with `withTransaction`, `lib/logger.ts`, `errors/app-error.ts`, `errors/messages.fa.ts`, `middleware/validate.ts`, `middleware/error-handler.ts`.
   - `app.ts` with Helmet, cookie-parser, JSON; `GET /api/health`.
   - Test setup with `MongoMemoryReplSet` and an empty `test/factories.ts`.
4. **Seed runner**
   - `src/seed/run.ts`: registry of seeders (empty for now), flags `--reset`, `--only=<name>`, `--size=<normal|large>`.
   - Production guard; stubs for Telegram and mail while seeding; fixed-seed random helper; `src/seed/data/` folder.
   - Script `seed` in `server/package.json`; `SEED_USER_PASSWORD` in `.env.example` and the env schema.
5. **Client shell**
   - Vite + React (JavaScript), Tailwind, shadcn/ui with `"tsx": false`, `jsconfig.json` with `@/` alias, Vazirmatn, `dir="rtl"`.
   - `app/providers.jsx`, `app/router.jsx` with an empty route for every page, `app/layout/` (right sidebar, header, mobile drawer).
   - `lib/api-client.js` (no refresh yet; that is 01), `lib/query-keys.js`, `lib/format.js`, `lib/url-state.js`, `lib/messages.fa.js`.
   - Shared components: `DataTable`, `PageHeader`, `ConfirmDialog`, `StatusBadge`, `MoneyText`, `QuantityText`, `JalaliDatePicker`, `EmptyState`.
   - Vite proxy for `/api` and `/uploads`.
6. **Client test setup**
   - Vitest + React Testing Library + MSW server, `renderWithProviders`.
   - Tests for `format.js` helpers.

## Seed data

Runner only. `npm run seed -w @inv/server -- --reset` connects, drops the dev database, runs zero seeders, and exits 0.

## Out of scope

Auth, every feature endpoint and page body, MSW handlers for feature endpoints (each feature adds its own).

## Tests

- Shared: `quantity(unit)`, `toman`, digit conversion, `paginated()`.
- Server: `/api/health`; error handler turns a Zod error into `VALIDATION_ERROR` with Persian field messages; unknown error → 500 without details.
- Client: `toPersianDigits`, `toLatinDigits`, `formatToman`, `formatQuantity`, `formatJalali`.

## Acceptance

- [ ] `npm install` at the root installs all three workspaces; `npm run dev` starts client (:5173) and server (:4000); `npm test`, `npm run lint` and `npm run typecheck -w @inv/server` pass.
- [ ] `docker-compose.yml` starts MongoDB as a single-node replica set (`rs0`); Vite proxies `/api` and `/uploads`.
- [ ] `shared` exports every enum, error code and schema listed in sub-PRDs 01–07 as plain `.js`; `npm run types -w @inv/shared` emits `.d.ts` so `z.infer<typeof productDto>` works in the server.
- [ ] Server has strict `tsconfig.json`; client has `jsconfig.json` only.
- [ ] `GET /api/health` returns `{ ok: true }`; env is validated at startup.
- [ ] Client renders the RTL shell with Vazirmatn, Persian digits and an empty route for every page.
- [ ] MSW is set up for client tests.
- [ ] Seed runner works with `--reset`, refuses in production; `SEED_USER_PASSWORD` documented.
- [ ] `.env.example` files list every variable; `.gitignore` covers `.env`, `server/uploads/`, `.claude/settings.local.json`.

## Decisions

## Contract changes
