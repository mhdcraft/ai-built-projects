# Client: React + Vite

Persian RTL single-page app in **TypeScript** (strict; `.tsx` for components, `.ts` for hooks and helpers). Import schemas and their types from `@inv/shared` (`productDto`, `ProductDto`); never hand-write a type a shared schema already describes. Tailwind CSS, shadcn/ui, React Router, TanStack Query and Table, React Hook Form + Zod.

## Structure

```
client/src/
├── main.tsx
├── app/
│   ├── router.tsx          # routes, RequireAuth, RequireRole('admin')
│   ├── providers.tsx       # QueryClient, Toaster (sonner), DirectionProvider rtl
│   └── layout/             # AppShell: collapsible right-side sidebar, header (Ctrl+K palette,
│                           # alerts, theme, user menu), mobile drawer, AuthLayout
├── components/ui/          # shadcn components (generated; edit sparingly)
├── components/             # shared app components: DataTable, PageHeader, ConfirmDialog,
│                           # StatusBadge, ToneBadge, SkuTag, MoneyText, MoneyFigure,
│                           # QuantityText, NumberInput, SearchInput, FilterBar, Pagination,
│                           # JalaliDatePicker, EmptyState, RecordCard
├── features/<feature>/     # auth, users, categories, suppliers, settings, products,
│   ├── api.ts              # movements, archive, dashboard (TanStack Query hooks)
│   ├── pages/              # route components
│   └── components/         # feature-only components, modals, forms
├── lib/
│   ├── api-client.ts       # axios instance: withCredentials, errors → ApiError, 401 refresh-retry interceptor
│   ├── query-keys.ts       # key factories per resource
│   ├── format.ts           # toPersianDigits, toLatinDigits, formatToman, formatQuantity, formatJalali
│   ├── url-state.ts        # useUrlState for search/filter/sort/pagination in the query string
│   ├── preferences.ts      # theme, table density, sidebar state (per device, in localStorage)
```

## Data fetching (TanStack Query)

- All server data goes through hooks in `features/<feature>/api.ts` (`useProducts(params)`, `useCreateProduct()`…). Components never call axios, `fetch` or `apiClient` directly; all HTTP goes through the axios instance in `lib/api-client.ts`.
- Query keys come from `lib/query-keys.ts` factories, for example `productKeys.list(params)`, `productKeys.detail(id)`.
- Parse responses with the DTO schema from `@inv/shared` in the hook (`productDto.parse`), so contract drift fails loudly in development.
- Lists use `placeholderData: keepPreviousData` so tables don't flash between pages.
- After any stock movement, invalidate `productKeys.all`, `movementKeys.all` and `dashboardKeys.all`. After archive or restore, also invalidate suppliers, categories and archived keys.
- The inline +/− popover uses an optimistic update with rollback in `onError` and a toast.

## Auth

- Cookies are httpOnly: the client never reads or stores tokens. The axios instance sets `withCredentials: true`.
- On a 401, an axios response interceptor calls `POST /api/auth/refresh` once (shared promise so parallel requests wait for one refresh), retries, and on failure clears the query cache and navigates to `/login`.
- `useMe()` is the source of truth for the user and role. Gate Admin UI with `isAdmin` from `useMe()`; the server enforces it anyway.

## Forms (React Hook Form + Zod)

- `useForm({ resolver: zodResolver(sharedSchema) })` with the schema from `@inv/shared`. Never write a parallel local schema; extend with `.extend()` only for UI-only fields (for example password confirmation).
- Every `useForm` sets `mode: 'onTouched'`: a field is validated when the user first leaves it, then on every change. A cross-field rule also needs `deps` on the other field.
- Map API `error.fields` to `setError` on the matching fields; other errors go to a toast with `error.message`.
- Number inputs accept Persian and Latin digits: normalize with `toLatinDigits` before validation.
- Quantity inputs use the product's unit: step 1 for pcs and box, 0.01 for kg (inline popover step 0.5 for kg).
- Product forms post `multipart/form-data` (image + fields).

## Tables (TanStack Table)

- One generic `DataTable` in `components/` with `manualPagination`, `manualSorting`, and `manualFiltering`. State comes from and goes to the URL via `useUrlState`.
- Page sizes 10 / 20 / 50; default 10. Search inputs debounce 300 ms.
- Every table has a loading skeleton and an empty state with a call to action. Below 640 px `DataTable` shows each row as a `RecordCard`, with a sort select in place of the headers: every column still appears. Place a column with `meta.card` (`media`, `badge`, `footer`, `wide`).

## RTL and Persian

- `<html dir="rtl" lang="fa">`, Vazirmatn font. Use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), never `ml-*`/`mr-*`/`left-*`/`right-*`.
- Icons that imply direction (chevrons, arrows) are mirrored with `rtl:rotate-180`.
- All visible text is Persian. Numbers render through `format.ts` with Persian digits. Money uses `formatToman` («۱۲٬۵۰۰ تومان»). Dates use `formatJalali` (date-fns-jalali); pickers use a Jalali calendar.
- Never send Persian digits or Jalali dates to the API: convert to Latin numbers and ISO UTC.

## UI conventions

- shadcn/ui with `"tsx": true` in `components.json`. The `@/` import alias points to `src/` through `tsconfig.json` paths and `vite.config.ts`.
- `npm run typecheck -w @inv/client` (`tsc --noEmit`) must pass; Vite itself does not type-check.
- shadcn/ui for every primitive (Dialog, Popover, DropdownMenu, Select, Command for searchable selects, Tabs, Toggle Group, Badge, Skeleton, Sonner toasts, Chart).
- Status badges: Out of stock red, Low stock amber, In stock green, always with icon and text.
- Destructive or irreversible actions (archive, restore, reject, block) use `ConfirmDialog`.
- Admin-only fields and actions are not rendered for Staff (not just disabled), except Approve, which is disabled until the email is verified.

## Design system

- Tokens live in `src/index.css` (light and `.dark`). Use token classes (`bg-card`, `text-muted-foreground`, `text-success`), never raw colours.
- Each colour has one meaning: `success` in stock / received, `info` shipped and links, `warning` low, `danger` out / destructive, `adjust` corrections. `marker` yellow and `bg-hazard` mean only «needs attention».
- Tinted labels go through `ToneBadge`; stock status through `StatusBadge`, movement type through `MovementTypeBadge`, SKU through `SkuTag`.
- Flat surfaces are separated by borders; only floating things (menus, dialogs, drawers) cast a shadow.
- Typed amounts and quantities use `NumberInput` (Persian digits, grouped). Its value still goes through the shared schema, which strips the separators.
- A wide table pins its name column with `meta: { pinned: true }`; the column with id `actions` is pinned automatically.
- `tabular-nums` goes on figures that stack in a column (money), not on whole tables: it spreads the digits inside names and dates.
- Check new screens in both themes and at 360 px.

## Mocks

- Development runs against the real server with seeded data (`npm run seed -w @inv/server -- --reset`); there is no mock mode.

## Env (`client/.env.example`)

No variables are required. The Telegram deep link comes from the API, so the client needs no bot settings. The API base is always the relative `/api` (Vite proxy in dev, reverse proxy in production).
