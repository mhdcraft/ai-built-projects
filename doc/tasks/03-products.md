# 03 — Products

Status: todo · Sub-PRD: [03-products](../prds/03-products.md) · Depends on: 02 · Branch: `feat/03-products`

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

## Tests

- Server: every filter alone and combined; stock-status filter follows the threshold; Staff responses have no `costPrice`; Staff `costPrice` ignored; `PATCH` with `quantity` → 400; image too large or wrong type → `INVALID_IMAGE`; replacing an image deletes the old file; unit lock with a fake movement document.
- Client: Cost price column and field hidden for Staff; filters write to the URL; form shows server field errors.

## Acceptance

- [ ] Search, every filter, sort and pagination work together on the server and survive a reload.
- [ ] Stock-status filter follows the current threshold from Settings.
- [ ] Staff responses never contain `costPrice`; Staff UI never shows it.
- [ ] Image upload rejects files over 2 MB or of the wrong type; replacing an image deletes the old file.
- [ ] Unit cannot be changed for a product with movements (unit test with a fake movement now; verified for real in 04).
- [ ] `PATCH` with `quantity` returns 400 `VALIDATION_ERROR`.
- [ ] Seed creates about 60 products with mixed units, suppliers and images; a second run changes nothing; Products page shows them with working filters.
- [ ] `npm test`, `npm run lint`, `npm run typecheck -w @inv/server` pass.

## Decisions

## Contract changes
