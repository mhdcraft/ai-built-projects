# Sub-PRDs: Product Inventory Manager

The full PRD (`docs/PRD.md`) is split into one foundations document and seven feature documents. Each feature sub-PRD has a **Server** section and a **Client** section, so one server task and one client task can run in parallel. Both depend only on `shared/` (the API contract) and on earlier phases.

| # | Sub-PRD | Server task | Client task | Depends on |
| --- | --- | --- | --- | --- |
| 00 | [Foundations](00-foundations.md) | T00 (sequential): monorepo, `shared/` contract, MSW mocks, app shells | | — |
| 01 | [Auth and users](01-auth-and-users.md) | S01 | C01 | 00 |
| 02 | [Categories, suppliers and settings](02-catalog-and-settings.md) | S02 | C02 | 00, 01 |
| 03 | [Products](03-products.md) | S03 | C03 | 02 |
| 04 | [Stock movements and low-stock alerts](04-stock-movements.md) | S04 | C04 | 03 |
| 05 | [Archive](05-archive.md) | S05 | C05 | 03, 04 |
| 06 | [Dashboard](06-dashboard.md) | S06 | C06 | 04 |
| 07 | [Password reset (later)](07-password-reset.md) | S07 | C07 | 01 |

## How to run a phase

1. Phase 00 runs alone, in one session on `main`. It writes every Zod schema, enum and error code from all sub-PRDs into `shared/`, plus MSW mock handlers. Merge it before anything else.
2. For each later phase, start two worktree sessions: `claude --worktree sNN-name` and `claude --worktree cNN-name`.
3. Server tasks edit only `server/`. Client tasks edit only `client/` and build against the MSW mocks.
4. If a task needs a contract change, it stops and notes the change under **Contract change requests** at the end of its task file. You apply the change on `main`.
5. When both tasks pass their acceptance checklists, merge both into `main` and push. Then start the next phase.

## Conventions in every sub-PRD

- **Shared contract:** the Zod schemas this feature adds to `shared/`. They are written in phase 00.
- **Server / Client:** what each side builds. These sections become the task files.
- **Acceptance:** checkboxes a task must tick before it is done.
- Rules from `00-foundations.md` apply everywhere and are not repeated.
