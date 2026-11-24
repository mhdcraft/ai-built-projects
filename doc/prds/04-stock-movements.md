# 04 — Stock movements and low-stock alerts

Every quantity change: the `applyMovement` service, the initial quantity on product create, Ship and Receive, inline +/− adjustments, the stock history modal, the global Stock Movements page, and Telegram low-stock alerts to Admins.

**Depends on:** 03 (products), 02 (settings, suppliers), 01 (Telegram `sendMessage`).

## Rules

**Quantity integrity**

- `applyMovement(productId, type, change, meta, actor)` is the **only** code that writes `Product.quantity`.
- No transactions: first a conditional atomic update of the product, then the movement insert; if the insert fails, the quantity change is undone with the opposite `$inc` and the error is returned. For a decrease: `findOneAndUpdate({ _id, isArchived: false, quantity: { $gte: -change } }, { $inc: { quantity: change } })`. No match → 409 `INSUFFICIENT_STOCK`, or `PRODUCT_ARCHIVED` if the product is archived.
- Movements are append-only. Mistakes are corrected with a new opposite adjustment.
- `change` is never 0. Precision follows the unit: whole numbers for pcs and box, up to 2 decimals for kg.
- `quantityBefore` and `quantityAfter` are the stock at recording time, even when `occurredAt` is backdated.
- `occurredAt` defaults to now, can be backdated on ship and receive, never in the future.
- Every movement saves `unitPrice` (product price now) and `unitCost`, and `createdBy` (the user who recorded it).

**Types**

| Type | Sign | Source | Extra fields |
| --- | --- | --- | --- |
| `initial` | + | `initialQuantity` > 0 on product create | — |
| `receive` | + | Adjust stock → Receive | `supplier` (defaults to the product's; any active supplier), `unitCost`, `description?` |
| `ship` | − | Adjust stock → Ship | `customer?`, `description?` |
| `adjustment` | ± | Inline +/− popover | `description?` |

**Cost on receive:** an Admin enters `unitCost` (prefilled with the current cost price) and the product's `costPrice` is set to it. When Staff receive, `unitCost` is the current `costPrice` and the product is unchanged. All other types save the current `costPrice` as `unitCost`.

**Inline +/− popover (client)**

1. Clicking + or − in the Quantity cell opens a popover. Each click changes the pending net change by 1 (pcs, box) or 0.5 (kg).
2. The popover shows the net change and the result (for example «+۳ → ۱۵»), its own + and − buttons, an optional description (≤ 300 characters), and Save / Cancel.
3. Save sends one `adjustment`. The row updates optimistically; on error it rolls back and shows a toast. Save is disabled while the net change is 0.
4. Cancel, Esc or clicking outside discards the change. − is disabled when the result would go below 0.

**Low-stock alerts**

- When a movement makes a product's status cross into Low stock or Out of stock (In → Low, In → Out, Low → Out), the bot messages every active Admin with a linked Telegram: product title, SKU, new quantity with unit, status, and who made the movement.
- No alert while the status stays the same. Only sent when `settings.lowStockAlerts` is true.
- Sent after the movement is saved. A failed send is logged and never affects the movement.

## Data

**StockMovement** (append-only)

| Field | Type | Rules |
| --- | --- | --- |
| product | ObjectId → Product | Required |
| type | `initial` \| `receive` \| `ship` \| `adjustment` | Required |
| change | Decimal128 | Signed, never 0 |
| quantityBefore / quantityAfter | Decimal128 | Snapshot |
| unitPrice | Integer (Toman) | Product price when recorded |
| unitCost | Integer (Toman) | See cost rules; never sent to Staff |
| supplier | ObjectId → Supplier | Receive only |
| customer | String | Ship only, optional, ≤ 100 characters |
| description | String | Optional, ≤ 300 characters |
| occurredAt | Date | Required |
| createdBy | ObjectId → User | Required; shown as «Created by» |
| createdAt | Date | Automatic |

**Indexes:** `{ product, occurredAt: -1 }`, `{ type, occurredAt: -1 }`, `{ supplier }`, `{ createdBy }`, `{ occurredAt: -1 }`.

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | /products | Any | (extends 03) accepts `initialQuantity`; > 0 creates an `initial` movement through `applyMovement` right after the product is created |
| POST | /products/:id/movements | Any | Body by type: `receive { quantity, supplier?, unitCost? (Admin), occurredAt?, description? }`, `ship { quantity, customer?, occurredAt?, description? }`, `adjustment { change, description? }`. Returns `{ movement, product }` |
| GET | /products/:id/movements | Any | That product's history, newest first, paginated (works for archived products too) |
| GET | /movements | Any | Global log. Filters: `type` (multi), `product`, `category`, `supplier`, `from`, `to`, `createdBy`; pagination; newest first by `occurredAt` |

**`movementDto`:** `_id, product { _id, title, sku, unit, isArchived }, category { _id, title }, type, change, quantityBefore, quantityAfter, unitPrice, unitCost? (Admin), value (|change| × unitPrice), supplier { _id, name } | null, customer, description, occurredAt, createdBy { _id, name }, createdAt`.

## Shared contract

`movementCreateSchema` (discriminated union on `type`), `movementDto`, `movementsQuerySchema`, `productMovementsQuerySchema`, `initialQuantity` added to `productCreateSchema`, `quantityForUnit(unit)` refinement.

## Server

- `movements` module: model, `applyMovement` service, controller, routes. Products' create calls `applyMovement` for `initialQuantity`.
- Decimal handling: convert inputs with `Decimal128.fromString(value.toFixed(2))`; validate precision against the unit before writing.
- Alerts: `alertService.checkAndNotify(before, after, product, actor)` computes old and new status with the current threshold and calls the Telegram `sendMessage` helper for each Admin. Call it after commit, without awaiting the result in the request path.
- Strip `unitCost` for Staff in `serializeMovement(doc, role)`.
- Tests: concurrent ships cannot go below 0; kg precision; backdating rules; cost rules for Admin vs Staff; alert fires only on a status crossing.

## Client

- **New product modal:** add «Initial quantity» (default 0, precision by unit).
- **Inline +/− popover** in the Quantity cell (rules above), with optimistic update through TanStack Query.
- **Adjust stock modal** (row action): tabs Receive and Ship.
  - Receive: quantity, supplier (searchable select, prefilled with the product's default), unit cost (Admin only, prefilled with cost price), Jalali date-time (default now, no future), description.
  - Ship: quantity, customer, date-time, description. Quantity cannot exceed current stock.
  - Live preview «current → result».
- **Stock history modal** (row action): date, type badge, change (+/−), before → after, supplier or customer, description, created by; 10 per page.
- **Stock Movements page:** table with date, product (with «Archived» tag), category, type badge, change with unit, before → after, supplier or customer, value (Toman), description, created by. Filters: type multi-select, product (searchable), category, supplier, Jalali date range, created by. All in the URL.
- After any movement, invalidate products, movements and dashboard queries.

## Acceptance

- [ ] Two simultaneous ships for the last units: one succeeds, one gets `INSUFFICIENT_STOCK`; quantity never goes negative.
- [ ] Every quantity change creates exactly one movement, and the sum of movements equals the product's quantity.
- [ ] kg accepts 2.25 and rejects 2.255; pcs rejects 1.5; the inline step is 0.5 for kg.
- [ ] Admin receive updates `costPrice`; Staff receive does not; Staff never see `unitCost`.
- [ ] A movement on an archived product returns `PRODUCT_ARCHIVED`.
- [ ] Alerts are sent once per crossing, not when switched off, and a Telegram failure does not fail the request.
- [ ] Inline popover rolls back on error and shows a toast.
