# 03 — Products

The product catalog: model, list with search/filters/sort, create and edit with image upload, SKU, unit and cost price. Changing quantity is **not** part of this sub-PRD: stock movements, the initial quantity, inline +/− and Adjust stock are in 04; Archive is in 05.

**Depends on:** 02 (categories, suppliers, settings threshold).

## Rules

- `quantity` is never written here. New products start at 0. The edit endpoint rejects a `quantity` field.
- Title and SKU are unique (case-insensitive), including against archived products.
- SKU: 3–30 characters of Latin letters, digits and hyphens, stored uppercase. «Generate» fills the next free code like `PRD-000123`.
- `unit` (`pcs`, `kg`, `box`; shown as «عدد», «کیلوگرم», «جعبه») is locked once the product has any movement → 409 `UNIT_LOCKED`.
- `costPrice` is Admin-only: Staff never receive it, and a `costPrice` sent by Staff is ignored.
- Only active suppliers can be set as the default supplier (`SUPPLIER_ARCHIVED` otherwise). A product whose supplier was later archived shows an «Archived» tag next to the supplier name.
- Stock status is computed from quantity and `settings.lowStockThreshold` (see 00).
- **Images:** optional jpg, png or webp up to 2 MB (`INVALID_IMAGE` otherwise). The server resizes to at most 800 px wide, saves as webp named by product id, and serves it from `/uploads/products/<id>.webp`. A new upload replaces the old file; removing clears `imageUrl` and deletes the file.

## Data

**Product**

| Field | Type | Rules |
| --- | --- | --- |
| title | String | Required, 2–100 characters, unique (case-insensitive), trimmed |
| sku | String | Required, unique (case-insensitive), uppercase |
| description | String | Optional, up to 1000 characters |
| category | ObjectId → Category | Required |
| supplier | ObjectId → Supplier | Optional default supplier |
| unit | `pcs` \| `kg` \| `box` | Default `pcs`; locked after first movement |
| price | Integer (Toman) | Required, ≥ 0; per unit (per kg for kg) |
| costPrice | Integer (Toman) | ≥ 0, default 0; Admin-only |
| quantity | Decimal128 | ≥ 0, default 0; written only by `applyMovement` (04) |
| imageUrl | String | Optional |
| isArchived / archivedAt / archivedBy | Boolean / Date / ObjectId → User | Default false; set by 05 |
| createdBy | ObjectId → User | Set on create |
| createdAt / updatedAt | Date | Automatic |

**Indexes:** `{ title }` and `{ sku }` unique with case-insensitive collation; `{ category, isArchived }`; `{ supplier }`; `{ quantity }`; `{ price }`; `{ createdAt: -1 }`.

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | /products | Any | Active products. Query: `search` (title or SKU), `category`, `supplier`, `stockStatus` (`in_stock`, `low_stock`, `out_of_stock`), `sort` (`title`, `quantity`, `price`, each ±; default `-createdAt`), pagination |
| GET | /products/next-sku | Any | `{ sku }`: the next free `PRD-NNNNNN` |
| POST | /products | Any | multipart: fields + optional `image` |
| GET | /products/:id | Any | Details |
| PATCH | /products/:id | Any | multipart: any field except quantity; optional new `image` |
| DELETE | /products/:id/image | Any | Remove the image |

`/products/next-sku` is an addition to the main PRD. Declare it (and `/products/archived` from 05) before `/products/:id`.

**`productDto`:** `_id, title, sku, description, category { _id, title }, supplier { _id, name, isArchived } | null, unit, price, costPrice? (Admin only), quantity (number), stockStatus, imageUrl, hasMovements, isArchived, createdAt, updatedAt`.

## Shared contract

`productCreateSchema` and `productUpdateSchema` (form fields as strings coerced to numbers, since multipart), `productsQuerySchema`, `productDto`, `nextSkuDto`, `skuSchema`.

## Server (S03)

- `products` module: model, service, controller, routes.
- List query builds a Mongo filter; `stockStatus` maps to quantity ranges using the current threshold. Use `$regex` on an escaped search string for title and SKU.
- `serializeProduct(doc, role)` converts `Decimal128` to number, adds `stockStatus` and `hasMovements`, and drops `costPrice` for Staff. Every product response goes through it.
- `upload` middleware: Multer memory storage, 2 MB limit, mime check; `imageService.save(productId, buffer)` with sharp; delete old file on replace.
- Duplicate title or SKU → 409 with a field error.

## Client (C03)

- **Products page header:** title, «New product» button, search (300 ms debounce), category filter, supplier filter, stock-status filter; all state in the URL.
- **Table (TanStack Table, server-side):** Image (40 px thumbnail or placeholder icon), Title, SKU, Category, Supplier (with «Archived» tag when needed), Price (Toman), Cost price (Admin only), Quantity with unit, Status badge, Created at (Jalali), Actions menu. Sortable: Title, Quantity, Price. Leave a slot in the Quantity cell for the inline +/− buttons and in the Actions menu for Adjust stock, Stock history (04) and Archive (05).
- **Product form modal** (New and Edit share it): image picker with preview and remove, title, SKU with «Generate» button, description, category select, unit select (disabled with a hint when `hasMovements`), price, cost price (Admin only), default supplier (searchable select from `/suppliers/options`). In Edit, quantity is shown read-only with the hint «Use Adjust stock to change quantity».
- Format helpers: `formatToman`, `formatQuantity(value, unit)`, `toPersianDigits`, `formatJalali`.

## Acceptance

- [ ] Search, every filter, sort and pagination work together on the server and survive a reload.
- [ ] Stock-status filter follows the current threshold from Settings.
- [ ] Staff responses never contain `costPrice`; Staff UI never shows it.
- [ ] Image upload rejects files over 2 MB or of the wrong type; replacing an image deletes the old file.
- [ ] Unit cannot be changed for a product with movements (verified once 04 exists; unit test with a fake movement now).
- [ ] `PATCH` with `quantity` returns 400 `VALIDATION_ERROR`.
