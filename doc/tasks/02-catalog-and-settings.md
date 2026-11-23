# 02 — Categories, suppliers and settings

Status: todo · Sub-PRD: [02-catalog-and-settings](../prds/02-catalog-and-settings.md) · Depends on: 01 · Branch: `feat/02-catalog-and-settings`

## Goal

The Settings document (threshold and alerts switch), the Categories card grid and the Suppliers table, with create and edit for Admin and Staff.

## Shared contract

`settingsDto`, `settingsUpdateSchema`, `categoryCreateSchema`, `categoryUpdateSchema`, `categoryDto`, `supplierCreateSchema`, `supplierUpdateSchema`, `supplierDto`, `suppliersQuerySchema`, `supplierOptionDto`.

## Slices

1. **Settings**
   - Server: Settings model; `settingsService.get()` (create with defaults, cache, invalidate on update), exported for 03 and 04; `GET /settings`, `PATCH /settings` (Admin).
   - Seed: settings with threshold 5 and alerts on.
   - Client: Settings page (Admin only): threshold input, alerts switch, Save; invalidate the settings query.
2. **Categories**
   - Server: Category model (case-insensitive unique title); `GET /categories` with `productCount` (0 until 03), `POST`, `PATCH`; `DUPLICATE_TITLE` with a field error.
   - Seed: `catalog.seed.ts` categories.
   - Client: Categories page: card grid, «New category» and Edit modal, card links to `/products?category=<id>`.
3. **Suppliers**
   - Server: Supplier model; `GET /suppliers` (search, sort, pagination, `productCount`), `GET /suppliers/options`, `POST`, `PATCH` (refuse archived with `SUPPLIER_ARCHIVED`); `DUPLICATE_NAME`.
   - Seed: suppliers.
   - Client: Suppliers page with `DataTable`, URL state, search, sort by name, «New supplier» / Edit modal, row links to `/products?supplier=<id>`, Archive action shown to Admins but disabled until 05; `useSupplierOptions()` hook.

## Seed data

`catalog.seed.ts`, upserted by title or name:

- **Settings:** `lowStockThreshold: 5`, `lowStockAlerts: true`.
- **About 8 categories** with Persian titles and descriptions, for example لوازم التحریر، مواد غذایی، شوینده‌ها، ابزارآلات، لوازم برقی، بسته‌بندی، نوشیدنی‌ها، بهداشتی. At least one category with no description.
- **About 12 suppliers** with Persian names and contact persons, phones with Latin digits (`0912…`), some with email and address, some with only a name. Enough to see two pages at page size 10.
- `createdBy` set to seeded users.

## Out of scope

Product counts other than 0 (come alive in 03); supplier archive and restore (05).

## Tests

- Server: duplicates case-insensitive → 409 with field error; Staff `PATCH /settings` → 403; settings change visible on next `GET` without restart; supplier search across name, phone and email.
- Client: Settings page hidden from Staff; supplier table sends search, sort and page in the query string.

## Acceptance

- [ ] Admin and Staff can create and edit categories and suppliers; duplicates show a field error in Persian.
- [ ] Supplier search, sort and pagination run on the server and survive a page reload.
- [ ] Staff cannot `PATCH /settings` (403); Settings page is hidden from Staff.
- [ ] Settings change is visible on the next `GET /settings` without a server restart.
- [ ] Seed creates settings, categories and suppliers; a second run changes nothing; both pages show seeded data.
- [ ] `npm test`, `npm run lint`, `npm run typecheck -w @inv/server` pass.

## Decisions

## Contract changes
