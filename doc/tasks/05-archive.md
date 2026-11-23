# 05 — Archive

Status: todo · Sub-PRD: [05-archive](../prds/05-archive.md) · Depends on: 04 · Branch: `feat/05-archive`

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

- **About 5 products** archived at different dates: 2 with stock still above 0 (to show the warning case on restore and archive), the rest at 0. They keep their movement history, so the Stock Movements page shows the «Archived» tag.
- **2 suppliers** archived: one still set as default supplier on a product (shows the «Archived» tag), one with past receives.
- Idempotent: archiving an archived item is a no-op.

## Out of scope

Category archiving (not allowed); hard delete (never).

## Tests

- Staff get 403 on archive and restore.
- Archived product refuses movements; archived supplier refused as default supplier and on receive.
- Archived product missing from list, counts and options, and back after restore.
- Title and SKU stay reserved while archived.
- Client: no Restore buttons for Staff; product archive dialog shows the stock warning.

## Acceptance

- [ ] Staff see the Archived page with no Restore buttons, and get 403 if they call archive or restore.
- [ ] An archived product disappears from Products, counts, selects and the Dashboard, and reappears after restore.
- [ ] Stock history of an archived product still opens.
- [ ] An archived supplier cannot be chosen on Receive or as a default supplier.
- [ ] Seed archives about 5 products and 2 suppliers; the Archived page shows both tabs filled; a second run changes nothing.
- [ ] `npm test`, `npm run lint`, `npm run typecheck -w @inv/server` pass.

## Decisions

## Contract changes
