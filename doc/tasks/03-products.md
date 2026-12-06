# 03 — Products

Status: in progress · Sub-PRD: [03-products](../prds/03-products.md) · Depends on: 02 · Branch: `feat/03-products`

## Goal

The product catalog: list with search, filters, sort and pagination; create and edit with SKU, unit, cost price and image upload. Quantity is not changed here.

## Shared contract

`productCreateSchema`, `productUpdateSchema`, `productsQuerySchema`, `productDto`, `nextSkuDto`, `skuSchema`.

## Slices

1. **List and filters**
   - Server: Product model and indexes; `serializeProduct(doc, role)` (Decimal128 → number, `stockStatus`, `hasMovements`, drop `costPrice` for Staff); `GET /products` (search, category, supplier, stockStatus from current threshold, sort, pagination); `GET /products/:id`. Category and supplier `productCount` now count real products.
   - Seed: `products.seed.ts` products.
   - Client: Products page header (search with debounce, category, supplier, stock-status filters, all in the URL); table with every column in the sub-PRD; Cost price column Admin only; slots for inline +/− and Actions menu items coming in 04 and 05.
2. **Create and edit**
   - Server: `GET /products/next-sku`, `POST /products`, `PATCH /products/:id` (multipart, reject `quantity`, `UNIT_LOCKED`, ignore Staff `costPrice`, refuse archived default supplier); `DUPLICATE_TITLE` / `DUPLICATE_SKU`.
   - Client: one product form modal for New and Edit: SKU with «Generate», unit select disabled when `hasMovements`, cost price Admin only, searchable default supplier, read-only quantity with hint in Edit.
3. **Images**
   - Server: `upload` middleware (memory, 2 MB, jpg/png/webp, `INVALID_IMAGE`); `imageService.save` with sharp → `uploads/products/<id>.webp`; replace deletes old file; `DELETE /products/:id/image`.
   - Seed: placeholder images for some products.
   - Client: image picker with preview and remove; 40 px thumbnail or placeholder icon in the table.

## Seed data

`products.seed.ts`, upserted by SKU, created through the products service:

- **About 60 products** spread over all seeded categories, Persian titles, SKUs `PRD-000001` and up.
- **Units mixed:** mostly `pcs`, about 10 `kg` (food items, with per-kg prices), about 8 `box`.
- **Prices and cost prices** in whole Toman, cost below price, a few with cost price 0.
- **Default supplier** on most products; about 8 without one.
- **Images:** about 15 products get a generated placeholder (a coloured square with the first letter, made with sharp and saved through `imageService`).
- **Quantity is 0 for all** at this stage, so every product shows Out of stock until 04 seeds movements. Do not set quantity here (rule 4).

## Out of scope

Initial quantity, Adjust stock, inline +/−, stock history (04); Archive (05).

## Acceptance

- [ ] Search, every filter, sort and pagination work together on the server and survive a reload.
- [x] Stock-status filter follows the current threshold from Settings.
- [x] Staff responses never contain `costPrice`; Staff UI never shows it.
- [x] Image upload rejects files over 2 MB or of the wrong type; replacing an image deletes the old file.
- [ ] Unit cannot be changed for a product with movements (verified in 04).
- [x] `PATCH` with `quantity` returns 400 `VALIDATION_ERROR`.
- [x] Seed creates about 60 products with mixed units, suppliers and images; a second run changes nothing; Products page shows them with working filters.
- [x] `npm run lint`, `npm run typecheck` pass.

## Decisions

- `initialQuantity` (already in the shared create schema) is ignored in 03: no form field, the service never writes it, quantity stays 0. 04 wires it to an `initial` movement.
- `hasMovements(productId)` is a stub returning `false`, used by the serializer and the `UNIT_LOCKED` check. 04 replaces its body.
- `lib/product-counts.ts` keeps its signature and becomes a `$group` aggregation on `isArchived: false`.
- Products follow the supplier convention: title is Persian-normalised on write; the search term is normalised and digit-folded, matched with an escaped `$regex` on title and SKU.
- Sort keeps the shared schema, adds an `_id` tie-break and uses the `fa` collation for title.
- The low-stock threshold is read per request; one helper defines the stock-status rule for both the filter and `serializeProduct`.
- Create generates the `_id` up front and decodes the image with sharp before any database write, so a bad image leaves nothing behind (`INVALID_IMAGE`).
- `imageUrl` stores a versioned URL (`/uploads/products/<id>.webp?v=<ts>`), set when the image changes, to bust browser caching.
- `SUPPLIER_ARCHIVED` fires only when `supplier` is in the PATCH payload and differs from the stored one. The Edit form shows an archived current supplier as a disabled «Archived» option and omits the field if untouched.
- `GET /products/:id` returns archived products; `PATCH` and `DELETE /image` on one return 409 `PRODUCT_ARCHIVED`.
- Staff `costPrice` is silently ignored: 0 on create, untouched on edit, no field in the Staff form.
- `next-sku` is the highest numeric `PRD-` suffix + 1, counting archived products; a race falls back to `DUPLICATE_SKU`.
- The seed is a hand-written fixture in `seed/data/products.ts` (explicit unit, prices, supplier, image flag per row).

## Contract changes

- `shared/src/schemas/product.ts`: `title` now uses `uniqueNameText(2, 100)` instead of `requiredText(2, 100)`, so Persian look-alike letters (ي/ك) are folded and cannot create two products with the same title. Same rule as category titles and supplier names. It is this feature's own schema, and no other schema or error code changed.
