# 02 — Categories, suppliers and settings

Categories (card grid), suppliers (table), and the single Settings document (low-stock threshold and alerts switch). Settings comes early because Products (03) needs the threshold for stock status, and Movements (04) needs the alerts switch.

**Depends on:** 00, 01 (auth middleware and roles).

## Rules

- Categories cannot be deleted or archived. Admin and Staff can create and edit them.
- Suppliers can be archived and restored by Admins only (the archive flow itself is in sub-PRD 05). Admin and Staff can create and edit them.
- Category titles and supplier names are unique (case-insensitive); archived suppliers still reserve their name.
- Product counts shown here count **active** products only. Until sub-PRD 03 exists, counts are 0.
- Settings is a single document, created with defaults on first read. A change takes effect immediately everywhere.

## Data

**Category**

| Field | Type | Rules |
| --- | --- | --- |
| title | String | Required, 2–50 characters, unique (case-insensitive), trimmed |
| description | String | Optional, up to 300 characters |
| createdAt / updatedAt | Date | Automatic |

**Supplier**

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required, 2–100 characters, unique (case-insensitive) |
| contactPerson | String | Optional, up to 100 characters |
| phone | String | Optional, stored with Latin digits |
| email | String | Optional, valid email |
| address | String | Optional, up to 300 characters |
| notes | String | Optional, up to 1000 characters |
| isArchived | Boolean | Default false |
| archivedAt / archivedBy | Date / ObjectId → User | Set by sub-PRD 05 |
| createdBy | ObjectId → User | Set on create |
| createdAt / updatedAt | Date | Automatic |

**Settings** (single document)

| Field | Type | Rules |
| --- | --- | --- |
| lowStockThreshold | Integer | ≥ 0, default 5 |
| lowStockAlerts | Boolean | Default true |
| updatedBy | ObjectId → User | Set on change |

## API

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | /categories | Any | All categories with `productCount` (not paginated; small list) |
| POST | /categories | Any | Create |
| PATCH | /categories/:id | Any | Edit |
| GET | /suppliers | Any | Active suppliers: `search` (name, phone, email), `sort` (`name`, `-name`, `-createdAt`), pagination; each with `productCount` |
| GET | /suppliers/options | Any | `{ _id, name }[]` of active suppliers for searchable selects |
| POST | /suppliers | Any | Create |
| PATCH | /suppliers/:id | Any | Edit (refused with `SUPPLIER_ARCHIVED` if archived) |
| GET | /settings | Any | `{ lowStockThreshold, lowStockAlerts }` |
| PATCH | /settings | Admin | Update either field |

`/suppliers/options` is an addition to the main PRD for the searchable selects in Products and Receive.

## Shared contract

`categoryCreateSchema`, `categoryUpdateSchema`, `categoryDto`, `supplierCreateSchema`, `supplierUpdateSchema`, `supplierDto`, `suppliersQuerySchema`, `supplierOptionDto`, `settingsDto`, `settingsUpdateSchema`.

## Server (S02)

- `categories`, `suppliers` and `settings` modules (model, service, controller, routes).
- `settingsService.get()` returns the document, creating it with defaults if missing; cached in memory and invalidated on update. Exported for use by products (03) and movements (04).
- Product counts via aggregation on `Product` where `isArchived: false`; return 0 if the collection is empty.
- Duplicate title or name → 409 `DUPLICATE_TITLE` / `DUPLICATE_NAME` with a Persian field error.

## Client (C02)

- **Categories page:** responsive card grid; each card shows title, description, active product count, created date (Jalali). «New category» button and Edit on each card open one modal (title, description). Clicking a card opens `/products?category=<id>`.
- **Suppliers page:** TanStack Table with name, contact person, phone, email, product count, created date; search, sort by name, pagination, all in the URL. «New supplier» and Edit open one modal with all fields. Admins also see an Archive action (wired in sub-PRD 05; disabled until then). Clicking a row opens `/products?supplier=<id>`.
- **Settings page (Admin only):** threshold input (integer ≥ 0), alerts switch, Save. On success invalidate the settings query.
- `useSupplierOptions()` hook for reuse in Products and Receive.

## Acceptance

- [ ] Admin and Staff can create and edit categories and suppliers; duplicates show a field error in Persian.
- [ ] Supplier search, sort and pagination run on the server and survive a page reload.
- [ ] Staff cannot `PATCH /settings` (403); Settings page is hidden from Staff.
- [ ] Settings change is visible on the next `GET /settings` without a server restart.
