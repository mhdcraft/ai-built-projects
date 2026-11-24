# T00 — Foundations

Status: todo · Sub-PRD: [00-foundations](../prds/00-foundations.md) (all of it; the **Shared contract** sections of 01–07) · Depends on: — · Branch: `feat/00-foundations`

## Goal

A working monorepo with the full API contract in `shared/`, a server and client that boot, the seed runner, and test setup on both sides. No feature logic.

## Shared contract

Writes all of `shared/`: enums, error codes with HTTP status map, common schemas (`objectId`, pagination, `paginated()`, `quantity(unit)`, `toman`, Persian→Latin digit preprocess), and every per-feature schema listed in sub-PRDs 01–07 (one file per feature in `shared/src/schemas/`).

## Slices

1. **Workspaces and tooling**
   - Root `package.json` with workspaces `@inv/shared`, `@inv/server`, `@inv/client`; scripts `dev`, `test`, `lint`.
   - ESLint + Prettier; local MongoDB service as single-node replica set `rs0` (`db:init-rs` script); `docker-compose.yml` as an optional alternative.
2. **Shared contract** (already done, in `shared/src/`): enums, errors, common helpers and every feature schema as TypeScript source with `z.infer` types, plus `contract.test.ts`. Review it and record any change under **Contract changes**.
3. **Server skeleton**
   - `tsconfig.json` (strict), `tsx watch` dev, `tsup` build (bundles `@inv/shared`, which ships as `.ts` source).
   - `config/env.ts` (Zod), `lib/db.ts` with `withTransaction`, `lib/logger.ts`, `errors/app-error.ts`, `errors/messages.fa.ts`, `middleware/validate.ts`, `middleware/error-handler.ts`.
   - `app.ts` with Helmet, cookie-parser, JSON; `GET /api/health`.
   - Test setup with `MongoMemoryReplSet` and an empty `test/factories.ts`.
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
6. **Client test setup**
   - Vitest + React Testing Library + MSW server, `renderWithProviders`.
   - Tests for `format.ts` helpers.

## Seed data

Runner only. `npm run seed -w @inv/server -- --reset` connects, drops the dev database, runs zero seeders, and exits 0.

## Out of scope

Auth, every feature endpoint and page body, MSW handlers for feature endpoints (each feature adds its own).

## Tests

- Shared: `quantity(unit)`, `toman`, digit conversion, `paginated()`.
- Server: `/api/health`; error handler turns a Zod error into `VALIDATION_ERROR` with Persian field messages; unknown error → 500 without details.
- Client: `toPersianDigits`, `toLatinDigits`, `formatToman`, `formatQuantity`, `formatJalali`.

## Acceptance

- [ ] `npm install` at the root installs all three workspaces; `npm run dev` starts client (:5173) and server (:4000); `npm test`, `npm run lint` and `npm run typecheck` pass.
- [ ] Local MongoDB runs as a single-node replica set (`rs0`) via `npm run db:init-rs -w @inv/server` (`docker-compose.yml` as an optional alternative); Vite proxies `/api` and `/uploads`.
- [x] `shared` exports every enum, error code and schema listed in sub-PRDs 01–07 as TypeScript source; its tests and typecheck pass.
- [ ] Server and client have strict `tsconfig.json`; `npm run typecheck` passes in every workspace.
- [ ] `GET /api/health` returns `{ ok: true }`; env is validated at startup.
- [ ] Client renders the RTL shell with Vazirmatn, Persian digits and an empty route for every page.
- [ ] MSW is set up for client tests.
- [ ] Seed runner works with `--reset`, refuses in production; `SEED_USER_PASSWORD` documented.
- [ ] `.env.example` files list every variable; `.gitignore` covers `.env`, `server/uploads/`, `.claude/settings.local.json`.

## Decisions

## Contract changes
