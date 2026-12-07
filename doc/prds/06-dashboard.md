# 06 — Dashboard

KPI cards, movement value cards (income, received value, profit), charts, the restock list and recent movements.

**Depends on:** 04 (movements with `unitPrice` and `unitCost`), 02 (threshold).

## Rules

- **Current-stock** figures (total products, stock value, stock value at cost, low and out of stock, value by category, restock list) count **active** products only.
- **History** figures (income, received value, profit, movements chart, recent movements) include archived products: archiving never changes past totals. Movements are counted by `occurredAt`.
- A **range selector** (7, 30 default, or 90 days, kept in the URL) controls the movement value cards and the movements chart. Ranges end now; the "previous range" is the same length right before it.
- Cards show a % change vs the previous range. If the previous value is 0, show «—» instead of a percentage.
- Admin-only figures (stock value at cost, received value, profit) are left out of Staff responses and not rendered for Staff.

| Figure | Formula | Who |
| --- | --- | --- |
| Total products | count of active products | All |
| Total stock value | Σ price × quantity | All |
| Stock value at cost | Σ costPrice × quantity | Admin |
| Low stock / Out of stock | counts by status with the current threshold | All |
| Income | Σ \|change\| × unitPrice over `ship` in range | All |
| Received value | Σ change × unitCost over `receive` in range | Admin |
| Profit | Σ \|change\| × (unitPrice − unitCost) over `ship` in range | Admin |

`initial` and `adjustment` movements never count toward income, received value or profit.

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | /dashboard/kpis | Any | `{ totalProducts, stockValue, stockValueAtCost?, lowStock, outOfStock }` |
| GET | /dashboard/movement-summary?days=30 | Any | `{ income: { current, previous }, receivedValue?: {…}, profit?: {…} }` |
| GET | /dashboard/movements-chart?days=30&metric=units\|value | Any | `[{ date, received, shipped }]`, one entry per day (Tehran days), zero-filled |
| GET | /dashboard/stock-value | Any | `[{ category { _id, title }, value }]` |
| GET | /dashboard/restock?limit=10 | Any | Low and out-of-stock products, lowest quantity first (`productDto` subset) |

Recent movements reuse `GET /movements?limit=10`.

## Shared contract

`dashboardRangeSchema` (`days` ∈ {7, 30, 90}), `kpisDto`, `movementSummaryDto`, `movementsChartQuerySchema`, `movementsChartDto`, `stockValueDto`, `restockDto`.

## Server

- `dashboard` module using MongoDB aggregation pipelines over `Product` and `StockMovement`. Convert `Decimal128` with `$toDouble` inside pipelines and round money to whole Toman.
- Group chart days in the `Asia/Tehran` time zone (`$dateTrunc` with `timezone`), and zero-fill missing days in the service.
- Strip Admin-only keys for Staff.

## Client

- Range selector at the top (shadcn toggle group).
- **KPI cards:** Total products, Total stock value (Admins also see value at cost), Low stock and Out of stock (clicking opens `/products?stockStatus=…`).
- **Movement value cards:** Income (all), Received value and Profit (Admin only), each with the % change and an up or down indicator.
- **Movements chart:** received and shipped per day as two series, with a Units / Value (Toman) toggle; Recharts via shadcn chart components; Jalali axis labels; Persian digits.
- **Stock value by category:** bar chart.
- **Needs restocking:** up to 10 rows with image, title, SKU, quantity with unit, supplier, status badge; «View all» opens Products filtered by status.
- **Recent movements:** last 10 with date, product, type, change, value, created by; «View all» opens Stock Movements.
- Each block has its own skeleton and empty state.

## Acceptance

- [ ] Figures match hand-calculated values on a hand-checked data set for 7, 30 and 90 days.
- [ ] Staff responses contain no `stockValueAtCost`, `receivedValue` or `profit`, and Staff see no such cards.
- [ ] Archived products are excluded from every current-stock figure and still counted in the history figures.
- [ ] The chart has one point per day with no gaps.
