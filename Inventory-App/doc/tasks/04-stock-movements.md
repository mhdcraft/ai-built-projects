# 04 — Stock movements and low-stock alerts

Status: in progress · Sub-PRD: [04-stock-movements](../prds/04-stock-movements.md) · Depends on: 03 · Branch: `feat/04-stock-movements`

## Goal

Every quantity change goes through `applyMovement`: initial quantity, Receive, Ship and inline adjustments. Adds the stock history modal, the Stock Movements page and Telegram low-stock alerts.

## Shared contract

`movementCreateSchema` (discriminated union on `type`), `movementDto`, `movementsQuerySchema`, `productMovementsQuerySchema`, `initialQuantity` in `productCreateSchema`, `quantityForUnit(unit)`.

## Slices

1. **`applyMovement` and initial quantity**
   - Server: StockMovement model and indexes; `applyMovement(productId, type, change, meta, actor)` with the conditional atomic update and a compensating `$inc` if the movement insert fails (no transactions); Decimal helpers; `INSUFFICIENT_STOCK`, `PRODUCT_ARCHIVED`; product create calls it for `initialQuantity`; `serializeMovement(doc, role)`.
   - Seed: `movements.seed.ts` initial movements.
   - Client: «Initial quantity» in the New product modal with precision by unit.
2. **Receive and Ship**
   - Server: `POST /products/:id/movements` for `receive` and `ship` with cost rules (Admin cost updates `costPrice`; Staff uses current cost), backdating rules, archived supplier refused.
   - Seed: backdated receive and ship history.
   - Client: Adjust stock modal with Receive and Ship tabs, Jalali date-time (no future), live preview, ship capped at current stock; invalidate products, movements and dashboard queries.
3. **Inline +/−**
   - Server: `adjustment` type.
   - Seed: a few adjustments with descriptions.
   - Client: popover in the Quantity cell (step 1 or 0.5 for kg, Save disabled at 0, − disabled below 0, Esc/outside cancels), optimistic update with rollback and toast.
4. **Stock history**
   - Server: `GET /products/:id/movements` (newest first, paginated, works for archived products).
   - Client: Stock history modal from the row menu, 10 per page.
5. **Stock Movements page**
   - Server: `GET /movements` with type (multi), product, category, supplier, from, to, createdBy.
   - Client: page with all columns and filters from the sub-PRD, all in the URL.
6. **Low-stock alerts**
   - Server: `alertService.checkAndNotify(before, after, product, actor)` after commit, not awaited; only on crossing into Low or Out; respects `lowStockAlerts`; failures logged.

## Seed data

`movements.seed.ts`, all through `applyMovement`, alerts stubbed:

- **Initial stock:** an `initial` movement about 180 days ago for about 50 of the 60 products. The rest keep 0 for now.
- **History:** about 180 days of `receive`, `ship` and `adjustment` movements (roughly 1,500 in total), spread across products and across the seeded active users. Admin receives vary `unitCost` so cost price changes over time.
- **Order matters:** generate all movements first, sort by `occurredAt`, then apply them in that order so `quantityBefore` and `quantityAfter` match the timeline. Use a fixed random seed.
- **Ship details:** about half with a Persian customer name; some with descriptions.
- **kg products:** quantities with decimals such as 12.5 and 3.25.
- **Final stock mix:** tune the last movements so roughly 60% are in stock, 25% low (1–5) and 15% out of stock.
- **Idempotent:** skip if movements already exist for seeded products (movements are append-only, so no upsert); `--reset` rebuilds them.

## Out of scope

Archive and restore (05); dashboard figures (06).

## Acceptance

- [x] Two simultaneous ships for the last units: one succeeds, one gets `INSUFFICIENT_STOCK`; quantity never goes negative.
- [x] Every quantity change creates exactly one movement, and the sum of movements equals the product's quantity.
- [x] kg accepts 2.25 and rejects 2.255; pcs rejects 1.5; the inline step is 0.5 for kg.
- [x] Admin receive updates `costPrice`; Staff receive does not; Staff never see `unitCost`.
- [x] A movement on an archived product returns `PRODUCT_ARCHIVED`.
- [ ] Alerts are sent once per crossing, not when switched off, and a Telegram failure does not fail the request.
- [x] Inline popover rolls back on error and shows a toast.
- [x] Seed produces about 180 days of history; for every product the sum of movements equals its quantity; the stock mix covers in, low and out of stock; a second run changes nothing.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

- Branched from `feat/03-products`: tasks 01–03 are not yet merged into `main`.
- A receive always has a supplier. An omitted one resolves to the product's default; if there is none or it is archived, `VALIDATION_ERROR` on `supplier`. An archived supplier sent explicitly is `SUPPLIER_ARCHIVED`. The form requires it.
- The inline popover's net change can be typed (Persian or Latin digits, unit precision), so large corrections and kg remainders are possible; the buttons still step 1, or 0.5 for kg.
- `GET /movements/creators` feeds the «Created by» filter for both roles (`GET /users` is Admin-only). It lists everyone who has recorded a movement, blocked users included.
- The supplier filter matches the movement's supplier, so it shows receives only.
- An Admin receive always sets `costPrice`, even when backdated: the last one recorded wins.
- If the `initial` movement fails after the product is created, the request still succeeds with quantity 0, the error is logged and the client warns. Products are never hard-deleted, and an error response would make a retry fail as a duplicate.
- Admins see unit cost on receive rows (history modal and Movements page), although the sub-PRD's column lists omit it.
- A correction fixes stock only: income, received value and profit keep the wrong movement (accepted for v1).
- Rows recorded more than 5 minutes after `occurredAt` show «ثبت‌شده در …», because `quantityBefore/After` are as of recording.
- Date-time input is a Jalali calendar plus HH:mm. Untouched means now (`occurredAt` is not sent); picking a past day keeps the current time. No lower limit.
- The optimistic inline update also updates the status badge; the date filter's `to` covers the whole day; the Movements page is fixed newest-first; `value` is rounded to whole Toman; Adjust stock opens on Receive and Ship is disabled at 0 stock; the product filter searches active products only.
- Type labels: «موجودی اولیه», «ورود», «خروج», «اصلاح»; the modal is «تنظیم موجودی».
- The cell's − button on a remainder smaller than one step (0.25 kg) opens the popover with that remainder, so it can be taken to zero.
- The seed passes a service-only `recordedAt` (never accepted from the API) that becomes `createdAt`, so seeded history does not all look backdated. A few rows are left backdated.

## Contract changes

- `shared/src/schemas/movement.ts` (this feature's file): added `movementCreatorsDto` for `GET /movements/creators`, and `receiveMovementSchemaFor` / `shipMovementSchemaFor` so each Adjust stock form validates with the shared schema plus the unit's precision.
- `shared/src/schemas/product.ts` (feature 03's file): `initialQuantity` now treats a cleared field as 0 and has a Persian message; before, an empty string was a validation error in English.
