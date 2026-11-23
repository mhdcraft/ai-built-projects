# Sub-PRDs: Product Inventory Manager

The full PRD (`doc/PRD.md`) is split into one foundations document and seven feature documents. Each feature sub-PRD is built by **one full-stack task**: a single session builds the server and client sides of that feature together, plus the seed data for its models. Task files live in `doc/tasks/`.

| # | Sub-PRD | Task | Depends on |
| --- | --- | --- | --- |
| 00 | [Foundations](00-foundations.md) | T00: monorepo, `shared/` contract, server and client shells, seed runner, MSW test setup | — |
| 01 | [Auth and users](01-auth-and-users.md) | 01 | 00 |
| 02 | [Categories, suppliers and settings](02-catalog-and-settings.md) | 02 | 00, 01 |
| 03 | [Products](03-products.md) | 03 | 02 |
| 04 | [Stock movements and low-stock alerts](04-stock-movements.md) | 04 | 03 |
| 05 | [Archive](05-archive.md) | 05 | 03, 04 |
| 06 | [Dashboard](06-dashboard.md) | 06 | 04 |
| 07 | [Password reset (later)](07-password-reset.md) | 07 | 01 |

## How to run a feature

1. T00 runs first, on `main`. It writes every Zod schema, enum and error code from all sub-PRDs into `shared/`, and the seed runner. Merge it before anything else.
2. For each feature, in order: branch `feat/NN-name` from `main`, open one session, and follow `doc/tasks/NN-*.md`.
3. Work in vertical slices: server endpoint and tests → seeder for that slice → client UI against the real server with seeded data.
4. Changes to `shared/` beyond the feature's own schemas are noted under **Contract changes** in the task file.
5. When the acceptance checklist passes, merge into `main` and push. Then start the next feature.

## Conventions in every sub-PRD

- **Shared contract:** the Zod schemas this feature adds to `shared/`. They are written in T00.
- **Server / Client:** what each side builds. The task file orders them into slices.
- **Acceptance:** checkboxes a task must tick before it is done.
- Rules from `00-foundations.md` apply everywhere and are not repeated.
