# Inventory Manager

Persian (RTL) product inventory manager for a small team. Every quantity change is a recorded stock movement. Roles: Admin and Staff. Login with Telegram OTP or email + password.

## Where the spec lives

- Sub-PRDs, one per feature: `docs/prds/` (start with `docs/prds/README.md` and `docs/prds/00-foundations.md`).
- Full PRD for reference only: `docs/PRD.md`. Read the sub-PRD for your task, not the whole PRD.
- Task files: `docs/tasks/` (`T00`, `S01`…`S07` server, `C01`…`C07` client). Each names its sub-PRD.
- Folder rules: `client/CLAUDE.md` and `server/CLAUDE.md` load when you work in those folders.

## Layout

```
shared/   Zod schemas, enums, error codes: the API contract
server/   Express 5 + Mongoose API, Telegram bot, mailer
client/   React + Vite + Tailwind + shadcn/ui, TanStack Query/Table, RHF + Zod
docs/     PRD, sub-PRDs, task files, prompts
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
npm run seed:admin -w @inv/server
```

MongoDB must run as a replica set (transactions). Locally: `docker compose up -d mongo` (single-node replica set `rs0`). Vite proxies `/api` and `/uploads` to the server, so cookies stay same-origin.

## Rules that apply everywhere

1. **`shared/` is the contract.** Request bodies, query params and response DTOs come from `@inv/shared`. Never redefine a schema locally on either side.
2. **Stay in your lane.** A server task edits only `server/`; a client task edits only `client/`. Neither edits `shared/` unless the task is T00 or explicitly a contract task.
3. **Contract changes:** if your task needs a change to `shared/`, stop, and add it under "Contract change requests" at the end of your task file. Do not work around it with local schemas or types. Contract changes are made on `main`, followed by `npm run types -w @inv/shared`.
4. **Quantity is written only by `applyMovement`** on the server. No other code, migration, seed or test helper may set `Product.quantity` directly.
5. **Never hard-delete** products, suppliers, categories, users or movements. Movements are append-only.
6. **Admin-only data** (`costPrice`, `unitCost`, received value, profit, stock value at cost) is removed from responses for Staff on the server and never rendered for Staff on the client.
7. **Auth uses httpOnly cookies only.** No tokens in response bodies, localStorage or JS-readable cookies.
8. **Persian UI:** all user-facing text is Persian; numbers in Persian digits; money in whole Toman with «تومان»; dates in Jalali. The API speaks Latin digits, integers for Toman, and ISO UTC dates.
9. **Errors** always use `{ error: { code, message, fields? } }` with codes from `@inv/shared/errors`.
10. **Secrets** live in `.env` (never committed). Add any new variable to the right `.env.example` and to the env schema.

## Working on a task

1. Read the task file and its sub-PRD sections. Use plan mode first and show the plan.
2. Write code and tests together. Run `npm test` and `npm run lint` for your workspace (server tasks also `npm run typecheck -w @inv/server`) before saying you are done.
3. Tick the task's acceptance checklist in the task file, and set its status in `docs/tasks/README.md`.
4. Commit with Conventional Commits, scoped by workspace: `feat(server): add applyMovement`, `fix(client): …`, `chore(shared): …`. Small, focused commits.
5. If something in the spec is ambiguous, ask instead of guessing. If you must choose to keep going, write the choice in the task file under "Decisions".

## Definition of done

- Acceptance checklist ticked; tests cover the business rules named in the sub-PRD.
- No lint errors. Server: no TypeScript errors and no `any` without a comment explaining why. Client: data crossing a boundary (API response, form, URL params) is checked with a shared Zod schema, since there is no compiler there.
- No `console.log` left in code (use the server logger).
- UI states covered: loading skeleton, empty state, error toast.

## Code style (both sides)

- ES modules (`"type": "module"`, `import`/`export`), named exports. `.ts` on the server, `.js` in `shared/`, `.jsx`/`.js` in the client. `kebab-case` file names, `PascalCase` components, `camelCase` functions.
- Client and shared: JSDoc is optional; add a short `/** … */` comment on exported hooks and helpers whose arguments aren't obvious, naming the Zod schema they expect.
- Prefer small pure functions; keep business rules in one place (server services; client hooks and helpers).
- Comments explain *why*, not *what*.
