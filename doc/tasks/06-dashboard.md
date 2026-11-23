# 06 — Dashboard

Status: todo · Sub-PRD: [06-dashboard](../prds/06-dashboard.md) · Depends on: 04 (and 05 if merged, for archived exclusion) · Branch: `feat/06-dashboard`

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
- **Hand-check data set:** the dashboard tests build their own small fixed data set with factories, so expected figures can be calculated by hand; they do not depend on the seed.

## Out of scope

New movement types or editing; CSV export (non-goal).

## Tests

- Formulas on a fixed data set for 7, 30 and 90 days, including kg decimals and the previous-range comparison.
- Archived products excluded from every figure.
- Staff responses contain no `stockValueAtCost`, `receivedValue`, `profit`.
- Chart has one point per day with no gaps (Tehran time zone).
- Client: Admin-only cards hidden for Staff; range selector writes to the URL.

## Acceptance

- [ ] Figures match hand-calculated values on the test data set for 7, 30 and 90 days.
- [ ] Staff responses contain no `stockValueAtCost`, `receivedValue` or `profit`, and Staff see no such cards.
- [ ] Archived products are excluded from every figure.
- [ ] The chart has one point per day with no gaps.
- [ ] With the normal seed, every dashboard block shows data and % changes for all three ranges.
- [ ] With `--size=large`, list and dashboard endpoints respond in under 300 ms.
- [ ] `npm test`, `npm run lint`, `npm run typecheck -w @inv/server` pass.

## Decisions

## Contract changes
