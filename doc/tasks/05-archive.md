# 05 — Archive

Status: in progress · Sub-PRD: [05-archive](../prds/05-archive.md) · Depends on: 04 · Branch: `feat/05-archive`

## Goal

Admins archive and restore products and suppliers; everyone can view the Archived page (Staff read-only). Archived items disappear from every other list, count and select.

## Shared contract

`archivedProductDto`, `archivedSupplierDto`, `archivedProductsQuerySchema`, `archivedSuppliersQuerySchema`.

## Slices

1. **Product archive and restore**
   - Server: `POST /products/:id/archive`, `/restore` (Admin, idempotent); `GET /products/archived` (search, newest archived first), declared before `/:id`.
   - Seed: `archive.seed.ts` archives products.
   - Client: Admin-only «Archive» in the Products row menu with confirm dialog and the «still has N units» warning.
2. **Supplier archive and restore**
   - Server: `POST /suppliers/:id/archive`, `/restore`; `GET /suppliers/archived`.
   - Seed: archives suppliers.
   - Client: enable the Archive action on the Suppliers table (Admin only, confirm); «Archived» tag next to the supplier name on products.
3. **Archived page and exclusion audit**
   - Server: check every list, count and option query filters `isArchived: false` (products list, category and supplier counts, supplier options, dashboard queries when they exist, movement filter options).
   - Client: Archived page with Products and Suppliers tabs, Restore (Admin only, confirm) and Stock history (reuses the 04 modal); invalidate products, suppliers, categories, archived and dashboard queries after archive or restore.

## Seed data

`archive.seed.ts`, through the archive services, `archivedBy` set to a seeded Admin:

- **About 5 products** archived at different dates: 2 with stock still above 0 (the archive warning case), the rest at 0. They keep their movement history, so the Stock Movements page shows the «Archived» tag.
- **2 suppliers** archived: one still set as default supplier on a product (shows the «Archived» tag), one with past receives.
- Idempotent: archiving an archived item is a no-op.

## Out of scope

Category archiving (not allowed); hard delete (never).

## Acceptance

- [x] Staff see the Archived page with no Restore buttons, and get 403 if they call archive or restore.
- [ ] An archived product disappears from Products, counts, selects and the Dashboard's current-stock figures, and reappears after restore. (Verified except the Dashboard, which task 06 builds.)
- [x] Stock history of an archived product still opens.
- [x] An archived supplier cannot be chosen on Receive or as a default supplier.
- [x] Seed archives about 5 products and 2 suppliers; the Archived page shows both tabs filled; a second run changes nothing.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

- Branched from `feat/04-stock-movements`: tasks 01–04 are not yet merged into `main`.
- Archiving does not rewrite history: current-stock figures exclude archived products, history figures (income, received value, profit, movements chart, recent movements) include them. PRD 00, 05, 06 and the full PRD are amended.
- The supplier archive dialog warns how many active products use it as their default. Archiving is still allowed.
- A duplicate title, SKU or name that belongs to an archived item says so in the field message, with the same error code.
- Restore is a plain confirm with no stock warning.
- The «Archived» tag on a supplier shows on products only, not on movement rows.
- The Suppliers tab of the Archived page has no search.
- The seed backdates product archives and ends those products’ movement history before the archive date, which needs a change in the 04 movements seeder. Suppliers are archived as of the seed run.
- On a database that already has movements past a planned archive date (seeded before this task, no `--reset`), the seed archives that product as of now instead.
- Fixed in passing: `ConfirmDialog` showed destructive actions (also reject and block) with a black button, not red.

## Contract changes

- `shared/src/schemas/archive.ts` (this feature's file): added `archivedPageQuerySchema`, the Archived page's URL state (`tab` plus the products query).
