# 06 — Dashboard

Status: done · Sub-PRD: [06-dashboard](../prds/06-dashboard.md) · Depends on: 04 (and 05 if merged, for archived exclusion) · Branch: `feat/06-dashboard`

## Goal

The Dashboard: KPI cards, income / received value / profit cards with % change, movements chart, stock value by category, restock list and recent movements.

## Shared contract

`dashboardRangeSchema`, `kpisDto`, `movementSummaryDto`, `movementsChartQuerySchema`, `movementsChartDto`, `stockValueDto`, `restockDto`.

## Slices

1. **KPIs**
   - Server: `GET /dashboard/kpis` (aggregation; `stockValueAtCost` Admin only).
   - Client: range selector (URL); KPI cards; Low and Out cards link to `/products?stockStatus=…`.
2. **Movement summary**
   - Server: `GET /dashboard/movement-summary?days=` with current and previous range; Admin-only keys stripped for Staff.
   - Client: Income, Received value, Profit cards with % change, «—» when previous is 0.
3. **Movements chart**
   - Server: `GET /dashboard/movements-chart?days=&metric=` grouped by Tehran day, zero-filled.
   - Client: two-series chart (shadcn chart / Recharts), Units / Value toggle, Jalali labels, Persian digits.
4. **Stock value by category**
   - Server: `GET /dashboard/stock-value`.
   - Client: bar chart.
5. **Restock list and recent movements**
   - Server: `GET /dashboard/restock?limit=10`; recent movements reuse `GET /movements?limit=10`.
   - Client: both lists with «View all» links; each block has its own skeleton and empty state.
6. **Large data set**
   - Seed: `--size=large` mode.
   - Check the 300 ms target on list and dashboard endpoints.

## Seed data

No new models. The 180-day history from 04 already covers the 90-day range and the previous 90 days, so every range shows a % change.

- **`--size=large`:** generates about 10,000 products and 100,000 movements (still through `applyMovement`, in batches) into the dev database, for checking the 300 ms performance target. Not run by default.

## Out of scope

New movement types or editing; CSV export (non-goal).

## Acceptance

- [x] Figures match hand-calculated values on a hand-checked data set for 7, 30 and 90 days.
- [x] Staff responses contain no `stockValueAtCost`, `receivedValue` or `profit`, and Staff see no such cards.
- [x] Archived products are excluded from every current-stock figure and still counted in the history figures.
- [x] The chart has one point per day with no gaps.
- [x] With the normal seed, every dashboard block shows data and % changes for all three ranges.
- [x] With `--size=large`, list and dashboard endpoints respond in under 300 ms.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

- **Branch:** `feat/06-dashboard` starts from `feat/05-archive`, because `main` does not have tasks 01–05 yet.
- **Range:** Tehran calendar days, today so far plus the N−1 days before; the previous range is the N full days before that. Cards and chart then add up. Early in the day the current range is a little shorter than the previous one.
- **Value chart:** received is priced at `unitCost`, shipped at `unitPrice`, so the chart matches the cards. `received` is therefore left out for Staff in `value` mode.
- **Units chart:** quantities of pcs, box and kg are added together; the chart says so.
- **Chart contents:** `receive` and `ship` only.
- **Time axis:** left to right, oldest first. Category bars grow left to right too.
- **URL:** both `days` and `metric`.
- **% change:** (current − previous) ÷ |previous| in whole percent, «—» when previous is 0. Green or red for Income and Profit; neutral for Received value and for 0%.
- **Zero cost price:** the formulas apply as written, so shipping a product with no cost counts its whole price as profit.
- **Rounding:** money is rounded per movement or product line and then summed, so totals match the values in Stock Movements.
- **Restock list:** lowest quantity first, ties by title; rows are display only; separate «View all» links for low and out of stock, because Products filters one status at a time.
- **Category chart:** categories with stock value above 0, biggest first.
- **Large seed:** adds bulk data on top of the normal seed; a second run adds nothing.
- **Slow lists:** this task may add indexes or tune queries of earlier features, without changing behaviour.
- **Cache:** saving Settings, a category or a supplier also refreshes the Dashboard queries (small edit in the task 02 hooks).
- **Chart days:** grouped with `$dateToString` in the Tehran time zone; it gives the same days as the `$dateTrunc` the sub-PRD mentions, already as `YYYY-MM-DD`.
- **Speed (101k movements, 10k products):** the `StockMovement` indexes on `type` and `occurredAt` gained `_id` (the list sort) and the money fields, and the Dashboard reads a period in six parallel time slices. Measured locally: slowest endpoint about 200 ms.

## Contract changes

- `movementsChartDto.received` is optional (`shared/src/schemas/dashboard.ts`, this feature's own file): it is Admin-only in `value` mode.
