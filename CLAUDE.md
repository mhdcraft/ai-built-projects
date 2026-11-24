# Inventory Manager

Persian (RTL) product inventory manager for a small team. Every quantity change is a recorded stock movement. Roles: Admin and Staff. Login with Telegram OTP or email + password.

## Where the spec lives

- Sub-PRDs, one per feature: `doc/prds/` (start with `doc/prds/README.md` and `doc/prds/00-foundations.md`).
- Full PRD for reference only: `doc/PRD.md`. Read the sub-PRD for your task, not the whole PRD.
- Task files: `doc/tasks/` (`T00` foundations, then `01`…`07`, one per feature). Each feature task is full-stack: one session builds its server and client parts together. Each names its sub-PRD.
- Folder rules: `client/CLAUDE.md` and `server/CLAUDE.md` load when you work in those folders.

## Layout

```
shared/   Zod schemas, enums, error codes: the API contract
server/   Express 5 + Mongoose API, Telegram bot, mailer
client/   React + Vite + Tailwind + shadcn/ui, TanStack Query/Table, RHF + Zod
doc/      PRD, sub-PRDs, task files, prompts
```

npm workspaces named `@inv/shared`, `@inv/server`, `@inv/client`. Languages differ by workspace:

| Workspace | Language |
| --- | --- |
| `server/` | **TypeScript** (strict) |
| `client/` | **Plain JavaScript** (`.jsx` components, `.js` hooks and helpers). Never add TypeScript, `.ts`/`.tsx` files or a `tsconfig.json` to the client |
| `shared/` | Plain JavaScript ES modules (Zod). No build step: the client imports the `.js` source directly. `npm run types` generates `.d.ts` files from it so the server gets full types |

## Commands (run from the repo root)

```bash
npm install                 # all workspaces
npm run dev                 # client (Vite, :5173) + server (:4000) together
npm run dev -w @inv/server  # one workspace only
npm test                    # Vitest in every workspace
npm run lint                # ESLint + Prettier check
npm run typecheck -w @inv/server   # tsc --noEmit (server only)
npm run types -w @inv/shared       # regenerate shared .d.ts after a contract change
npm run seed:admin -w @inv/server            # first Admin (also used in production)
npm run seed -w @inv/server -- --reset       # dev demo data for every feature built so far
```

MongoDB must run as a replica set (transactions). Locally: `docker compose up -d mongo` (single-node replica set `rs0`). Vite proxies `/api` and `/uploads` to the server, so cookies stay same-origin.

## Rules that apply everywhere

1. **`shared/` is the contract.** Request bodies, query params and response DTOs come from `@inv/shared`. Never redefine a schema locally on either side.
2. **Scope of a feature task.** A feature task edits `server/`, `client/`, and the feature's own schema file in `shared/src/schemas/`. It does not touch other features' code except where its sub-PRD says so (for example 04 extends product create).
3. **Contract changes:** a change to shared enums, error codes or common schemas, or to another feature's schemas, is noted under "Contract changes" in the task file with the reason. Never work around the contract with local schemas or types. After any `shared/` change run `npm run types -w @inv/shared`.
4. **Quantity is written only by `applyMovement`** on the server. No other code, migration, seed or test helper may set `Product.quantity` directly.
5. **Never hard-delete** products, suppliers, categories, users or movements. Movements are append-only.
6. **Admin-only data** (`costPrice`, `unitCost`, received value, profit, stock value at cost) is removed from responses for Staff on the server and never rendered for Staff on the client.
7. **Auth uses httpOnly cookies only.** No tokens in response bodies, localStorage or JS-readable cookies.
8. **Persian UI:** all user-facing text is Persian; numbers in Persian digits; money in whole Toman with «تومان»; dates in Jalali. The API speaks Latin digits, integers for Toman, and ISO UTC dates.
9. **Errors** always use `{ error: { code, message, fields? } }` with codes from `@inv/shared/errors`.
10. **Secrets** live in `.env` (never committed). Add any new variable to the right `.env.example` and to the env schema.

## Working on a task

1. Branch from `main` (`feat/03-products`). Read the task file and its sub-PRD. Use plan mode first and show the plan.
2. Work slice by slice, in the order the task file lists: server part with tests, then the seeder update for that slice, then the client part against the real server with seeded data.
3. Write code and tests together. Run `npm test`, `npm run lint` and `npm run typecheck -w @inv/server` before saying you are done, and check that `npm run seed -w @inv/server -- --reset` still works.
4. Tick the task's acceptance checklist in the task file, and set its status in `doc/tasks/README.md`.
5. Commit with Conventional Commits, scoped by workspace even inside one task: `feat(server): add applyMovement`, `feat(client): …`, `chore(shared): …`, `chore(seed): …`. Small, focused commits.
6. If something in the spec is ambiguous, ask instead of guessing. If you must choose to keep going, write the choice in the task file under "Decisions".

## Definition of done

- Acceptance checklist ticked; tests cover the business rules named in the sub-PRD.
- No lint errors. Server: no TypeScript errors and no `any` without a comment explaining why. Client: data crossing a boundary (API response, form, URL params) is checked with a shared Zod schema, since there is no compiler there.
- No `console.log` left in code (use the server logger).
- UI states covered: loading skeleton, empty state, error toast.

## Code style (both sides)

- ES modules (`"type": "module"`, `import`/`export`), named exports. `.ts` on the server, `.js` in `shared/`, `.jsx`/`.js` in the client. `kebab-case` file names, `PascalCase` components, `camelCase` functions.
- Client and shared: JSDoc is optional; add a short `/** … */` comment on exported hooks and helpers whose arguments aren't obvious, naming the Zod schema they expect.
- Prefer small pure functions; keep business rules in one place (server services; client hooks and helpers).

## Agent skills

### Issue tracker

GitHub Issues via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
- Comments explain *why*, not *what*.
