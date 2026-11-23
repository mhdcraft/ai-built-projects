# 05 — Archive

Archive and restore for products and suppliers, and the Archived page. Nothing is ever hard-deleted. Categories cannot be archived.

**Depends on:** 03 (products), 04 (stock history modal, archived-product guard in `applyMovement`), 02 (suppliers).

## Rules

- Only Admins archive and restore. Staff can open the Archived page read-only.
- Archiving sets `isArchived: true`, `archivedAt` and `archivedBy`; restoring clears them.
- A product with stock above 0 can be archived; the confirm dialog warns «This product still has N units in stock» (N formatted with unit).
- Archived products keep their quantity, image and history. They are excluded from Products, Dashboard figures, category and supplier product counts, and every selection list. Their movements stay in the Stock Movements log with an «Archived» tag.
- Stock cannot change while a product is archived (`PRODUCT_ARCHIVED`, enforced in `applyMovement`).
- An archived supplier stays linked to its products and past movements, but cannot be picked for a new receive or as a default supplier (`SUPPLIER_ARCHIVED`) and cannot be edited.
- Archived products and suppliers still reserve their title, SKU and name, so restoring never creates a duplicate.

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | /products/:id/archive | Admin | Archive |
| POST | /products/:id/restore | Admin | Restore |
| GET | /products/archived | Any | Archived products: `search` (title or SKU), pagination, newest archived first |
| POST | /suppliers/:id/archive | Admin | Archive |
| POST | /suppliers/:id/restore | Admin | Restore |
| GET | /suppliers/archived | Any | Archived suppliers: pagination, newest archived first |

Declare the `/archived` routes before `/:id` in Express.

**`archivedProductDto`:** `productDto` + `archivedAt`, `archivedBy { _id, name }`. **`archivedSupplierDto`:** `supplierDto` + `archivedAt`, `archivedBy { _id, name }`.

## Shared contract

`archivedProductDto`, `archivedSupplierDto`, `archivedProductsQuerySchema`, `archivedSuppliersQuerySchema`.

## Server (S05)

- Archive and restore handlers in the products and suppliers modules; both idempotent (archiving an archived item returns it unchanged).
- Verify every existing list, count and option query filters `isArchived: false` (products list, categories and suppliers counts, supplier options, dashboard, movement filters).
- Tests: archived product refuses movements; archived supplier refused as default supplier and on receive; restore makes the item visible again.

## Client (C05)

- **Archive actions:** Admin-only «Archive» in the Products row menu and the Suppliers table, each with a confirm dialog (product dialog includes the stock warning).
- **Archived page** (route visible to both roles): tabs Products and Suppliers.
  - Products: image, title, SKU, category, price, quantity with unit, archived at (Jalali), archived by; title/SKU search; actions Restore (Admin only, confirm) and Stock history (reuses the 04 modal).
  - Suppliers: name, phone, archived at, archived by; action Restore (Admin only, confirm).
- After archive or restore, invalidate products, suppliers, categories, archived and dashboard queries.

## Acceptance

- [ ] Staff see the Archived page with no Restore buttons, and get 403 if they call archive or restore.
- [ ] An archived product disappears from Products, counts, selects and the Dashboard, and reappears after restore.
- [ ] Stock history of an archived product still opens.
- [ ] An archived supplier cannot be chosen on Receive or as a default supplier.
