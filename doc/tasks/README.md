# Tasks

One task per feature. Each task is **full-stack**: a single session builds the server part, the seed data and the client part of that feature, in vertical slices. Run them in order; a task starts only when the tasks it depends on are merged into `main`.

| ID | Task | Sub-PRD | Depends on | Branch | Status |
| --- | --- | --- | --- | --- | --- |
| T00 | [Foundations](T00-foundations.md) | [00](../prds/00-foundations.md) | — | `feat/00-foundations` | todo |
| 01 | [Auth and users](01-auth-and-users.md) | [01](../prds/01-auth-and-users.md) | T00 | `feat/01-auth-and-users` | todo |
| 02 | [Categories, suppliers and settings](02-catalog-and-settings.md) | [02](../prds/02-catalog-and-settings.md) | 01 | `feat/02-catalog-and-settings` | todo |
| 03 | [Products](03-products.md) | [03](../prds/03-products.md) | 02 | `feat/03-products` | todo |
| 04 | [Stock movements and low-stock alerts](04-stock-movements.md) | [04](../prds/04-stock-movements.md) | 03 | `feat/04-stock-movements` | todo |
| 05 | [Archive](05-archive.md) | [05](../prds/05-archive.md) | 04 | `feat/05-archive` | todo |
| 06 | [Dashboard](06-dashboard.md) | [06](../prds/06-dashboard.md) | 04 | `feat/06-dashboard` | todo |
| 07 | [Password reset (later)](07-password-reset.md) | [07](../prds/07-password-reset.md) | 01 | `feat/07-password-reset` | todo |

Status values: `todo`, `in progress`, `done`.

## Routine for every task

1. `git switch main && git pull`, then `git switch -c <branch>`.
2. Read the task file and the sub-PRD it names. Start in plan mode and show the plan.
3. For each slice, in order:
   1. **Server:** model, service, routes, serializer, tests.
   2. **Seed:** extend the feature's seeder so the slice has realistic data. Run `npm run seed -w @inv/server -- --reset`.
   3. **Client:** the UI for the slice, against the real server and the seeded data, plus client tests with MSW handlers for the new endpoints.
   4. Commit per workspace: `feat(server): …`, `chore(seed): …`, `feat(client): …`.
4. Run `npm test`, `npm run lint`, `npm run typecheck -w @inv/server`, and the seed twice (the second run must change nothing).
5. Tick the acceptance checklist, set the status above to `done`, merge into `main`, push.

## Seed data by task

| Task | What the seed adds |
| --- | --- |
| T00 | The runner only (`--reset`, `--only`, production guard) |
| 01 | Users in every state and role |
| 02 | Settings, categories, suppliers |
| 03 | Products (quantity 0) |
| 04 | Initial stock and about 180 days of movement history |
| 05 | Archived products and suppliers |
| 06 | `--size=large` data set for performance checks |
| 07 | Nothing new |

## Task file sections

Goal · Shared contract · Slices · Seed data · Out of scope · Tests · Acceptance · Decisions · Contract changes.

- **Decisions:** choices made where the spec was unclear, with the reason.
- **Contract changes:** any change to `shared/` beyond this feature's own schema file, with the reason.
