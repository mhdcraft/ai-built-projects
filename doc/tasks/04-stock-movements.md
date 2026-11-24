# 04 — Stock movements and low-stock alerts

Status: todo · Sub-PRD: [04-stock-movements](../prds/04-stock-movements.md) · Depends on: 03 · Branch: `feat/04-stock-movements`

## Goal

Every quantity change goes through `applyMovement`: initial quantity, Receive, Ship and inline adjustments. Adds the stock history modal, the Stock Movements page and Telegram low-stock alerts.

## Shared contract

`movementCreateSchema` (discriminated union on `type`), `movementDto`, `movementsQuerySchema`, `productMovementsQuerySchema`, `initialQuantity` in `productCreateSchema`, `quantityForUnit(unit)`.

## Slices

1. **`applyMovement` and initial quantity**
   - Server: StockMovement model and indexes; `applyMovement(productId, type, change, meta, actor)` with the conditional atomic update and a compensating `$inc` if the movement insert fails (no transactions); Decimal helpers; `INSUFFICIENT_STOCK`, `PRODUCT_ARCHIVED`; product create calls it for `initialQuantity`; `serializeMovement(doc, role)`; `test/factories.ts` creates stock through it.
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

## Tests

- Two simultaneous ships for the last units: one succeeds, one gets `INSUFFICIENT_STOCK`.
- Sum of movements equals quantity after a mixed sequence.
- kg 2.25 accepted, 2.255 rejected; pcs 1.5 rejected.
- Admin receive updates `costPrice`; Staff receive does not; Staff never see `unitCost`.
- Movement on archived product → `PRODUCT_ARCHIVED`; future `occurredAt` refused.
- Alert fires only on a crossing, not when switched off; Telegram failure does not fail the request.
- Client: inline popover rolls back on error with a toast; ship quantity above stock blocked in the form.

## Acceptance

- [ ] Two simultaneous ships for the last units: one succeeds, one gets `INSUFFICIENT_STOCK`; quantity never goes negative.
- [ ] Every quantity change creates exactly one movement, and the sum of movements equals the product's quantity.
- [ ] kg accepts 2.25 and rejects 2.255; pcs rejects 1.5; the inline step is 0.5 for kg.
- [ ] Admin receive updates `costPrice`; Staff receive does not; Staff never see `unitCost`.
- [ ] A movement on an archived product returns `PRODUCT_ARCHIVED`.
- [ ] Alerts are sent once per crossing, not when switched off, and a Telegram failure does not fail the request.
- [ ] Inline popover rolls back on error and shows a toast.
- [ ] Seed produces about 180 days of history; for every product the sum of movements equals its quantity; the stock mix covers in, low and out of stock; a second run changes nothing.
- [ ] `npm test`, `npm run lint`, `npm run typecheck` pass.

## Decisions

## Contract changes
