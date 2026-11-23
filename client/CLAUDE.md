# Client: React + Vite

Persian RTL single-page app. Plain JavaScript (`.jsx` for components, `.js` for hooks and helpers); no TypeScript, even though the server uses it. Import schemas from `@inv/shared` (plain `.js`) and validate with Zod instead of relying on types. Tailwind CSS, shadcn/ui, React Router, TanStack Query and Table, React Hook Form + Zod.

## Structure

```
client/src/
├── main.jsx
├── app/
│   ├── router.jsx          # routes, RequireAuth, RequireRole('admin')
│   ├── providers.jsx       # QueryClient, Toaster (sonner), DirectionProvider rtl
│   └── layout/             # AppShell: right-side sidebar, header, mobile drawer
├── components/ui/          # shadcn components (generated; edit sparingly)
├── components/             # shared app components: DataTable, PageHeader, ConfirmDialog,
│                           # StatusBadge, MoneyText, QuantityText, JalaliDatePicker, EmptyState
├── features/<feature>/     # auth, users, categories, suppliers, settings, products,
│   ├── api.js              # movements, archive, dashboard (TanStack Query hooks)
│   ├── pages/              # route components
│   └── components/         # feature-only components, modals, forms
├── lib/
│   ├── api-client.js       # fetch wrapper: credentials 'include', error parsing, 401 refresh-retry
│   ├── query-keys.js       # key factories per resource
│   ├── format.js           # toPersianDigits, toLatinDigits, formatToman, formatQuantity, formatJalali
│   ├── url-state.js        # useUrlState for search/filter/sort/pagination in the query string
│   └── messages.fa.js      # fallback Persian messages by error code
└── mocks/                  # MSW handlers (enabled with VITE_USE_MOCKS=true)
```

## Data fetching (TanStack Query)

- All server data goes through hooks in `features/<feature>/api.js` (`useProducts(params)`, `useCreateProduct()`…). Components never call `fetch` or `apiClient` directly.
- Query keys come from `lib/query-keys.js` factories, for example `productKeys.list(params)`, `productKeys.detail(id)`.
- Parse responses with the DTO schema from `@inv/shared` in the hook (`productDto.parse`), so contract drift fails loudly in development.
- Lists use `placeholderData: keepPreviousData` so tables don't flash between pages.
- After any stock movement, invalidate `productKeys.all`, `movementKeys.all` and `dashboardKeys.all`. After archive or restore, also invalidate suppliers, categories and archived keys.
- The inline +/− popover uses an optimistic update with rollback in `onError` and a toast.

## Auth

- Cookies are httpOnly: the client never reads or stores tokens. `apiClient` sends `credentials: 'include'`.
- On a 401, `apiClient` calls `POST /api/auth/refresh` once (shared promise so parallel requests wait for one refresh), retries, and on failure clears the query cache and navigates to `/login`.
- `useMe()` is the source of truth for the user and role. Gate Admin UI with `isAdmin` from `useMe()`; the server enforces it anyway.

## Forms (React Hook Form + Zod)

- `useForm({ resolver: zodResolver(sharedSchema) })` with the schema from `@inv/shared`. Never write a parallel local schema; extend with `.extend()` only for UI-only fields (for example password confirmation).
- Map API `error.fields` to `setError` on the matching fields; other errors go to a toast with `error.message`.
- Number inputs accept Persian and Latin digits: normalize with `toLatinDigits` before validation.
- Quantity inputs use the product's unit: step 1 for pcs and box, 0.01 for kg (inline popover step 0.5 for kg).
- Product forms post `multipart/form-data` (image + fields).

## Tables (TanStack Table)

- One generic `DataTable` in `components/` with `manualPagination`, `manualSorting`, and `manualFiltering`. State comes from and goes to the URL via `useUrlState`.
- Page sizes 10 / 20 / 50; default 10. Search inputs debounce 300 ms.
- Every table has a loading skeleton, an empty state with a call to action, and horizontal scroll on mobile.

## RTL and Persian

- `<html dir="rtl" lang="fa">`, Vazirmatn font. Use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), never `ml-*`/`mr-*`/`left-*`/`right-*`.
- Icons that imply direction (chevrons, arrows) are mirrored with `rtl:rotate-180`.
- All visible text is Persian. Numbers render through `format.js` with Persian digits. Money uses `formatToman` («۱۲٬۵۰۰ تومان»). Dates use `formatJalali` (date-fns-jalali); pickers use a Jalali calendar.
- Never send Persian digits or Jalali dates to the API: convert to Latin numbers and ISO UTC.

## UI conventions

- shadcn/ui is set up for JavaScript: `"tsx": false` in `components.json`, so the CLI generates `.jsx` files. The `@/` import alias points to `src/` through `jsconfig.json` and `vite.config.js`.
- shadcn/ui for every primitive (Dialog, Popover, DropdownMenu, Select, Command for searchable selects, Tabs, Toggle Group, Badge, Skeleton, Sonner toasts, Chart).
- Status badges: Out of stock red, Low stock amber, In stock green, always with text.
- Destructive or irreversible actions (archive, restore, reject, block) use `ConfirmDialog`.
- Admin-only fields and actions are not rendered for Staff (not just disabled), except Approve, which is disabled until the email is verified.

## Mocks and parallel work

- MSW handlers in `src/mocks/handlers/<feature>.js` return data that passes the shared DTO schemas. Run with `VITE_USE_MOCKS=true npm run dev -w @inv/client` while the server task is not merged yet.
- When the server side lands, the same UI must work with mocks off. Do not leave mock-only behaviour in components.

## Testing

- Vitest + React Testing Library + MSW. Test behaviour, not implementation: forms show field errors, tables send the right query params, Admin-only UI hidden for Staff, optimistic rollback on error.
- Render helper `renderWithProviders` wraps QueryClient, router and direction provider.

## Env (`client/.env.example`)

`VITE_USE_MOCKS`. The Telegram deep link comes from the API, so the client needs no bot settings. The API base is always the relative `/api` (Vite proxy in dev, reverse proxy in production).
