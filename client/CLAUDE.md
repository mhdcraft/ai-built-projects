# Client: React + Vite

Persian RTL single-page app in **TypeScript** (strict; `.tsx` for components, `.ts` for hooks and helpers). Import schemas and their types from `@inv/shared` (`productDto`, `ProductDto`); never hand-write a type a shared schema already describes. Tailwind CSS, shadcn/ui, React Router, TanStack Query and Table, React Hook Form + Zod.

## Structure

```
client/src/
├── main.tsx
├── app/
│   ├── router.tsx          # routes, RequireAuth, RequireRole('admin')
│   ├── providers.tsx       # QueryClient, Toaster (sonner), DirectionProvider rtl
│   └── layout/             # AppShell: right-side sidebar, header, mobile drawer
├── components/ui/          # shadcn components (generated; edit sparingly)
├── components/             # shared app components: DataTable, PageHeader, ConfirmDialog,
│                           # StatusBadge, MoneyText, QuantityText, JalaliDatePicker, EmptyState
├── features/<feature>/     # auth, users, categories, suppliers, settings, products,
│   ├── api.ts              # movements, archive, dashboard (TanStack Query hooks)
│   ├── pages/              # route components
│   └── components/         # feature-only components, modals, forms
├── lib/
│   ├── api-client.ts       # axios instance: withCredentials, errors → ApiError, 401 refresh-retry interceptor
│   ├── query-keys.ts       # key factories per resource
│   ├── format.ts           # toPersianDigits, toLatinDigits, formatToman, formatQuantity, formatJalali
│   ├── url-state.ts        # useUrlState for search/filter/sort/pagination in the query string
│   └── messages.fa.ts      # fallback Persian messages by error code
└── mocks/                  # MSW handlers for tests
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
- Every table has a loading skeleton, an empty state with a call to action, and horizontal scroll on mobile.

## RTL and Persian

- `<html dir="rtl" lang="fa">`, Vazirmatn font. Use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), never `ml-*`/`mr-*`/`left-*`/`right-*`.
- Icons that imply direction (chevrons, arrows) are mirrored with `rtl:rotate-180`.
- All visible text is Persian. Numbers render through `format.ts` with Persian digits. Money uses `formatToman` («۱۲٬۵۰۰ تومان»). Dates use `formatJalali` (date-fns-jalali); pickers use a Jalali calendar.
- Never send Persian digits or Jalali dates to the API: convert to Latin numbers and ISO UTC.

## UI conventions

- shadcn/ui with `"tsx": true` in `components.json`. The `@/` import alias points to `src/` through `tsconfig.json` paths and `vite.config.ts`.
- `npm run typecheck -w @inv/client` (`tsc --noEmit`) must pass; Vite itself does not type-check.
- shadcn/ui for every primitive (Dialog, Popover, DropdownMenu, Select, Command for searchable selects, Tabs, Toggle Group, Badge, Skeleton, Sonner toasts, Chart).
- Status badges: Out of stock red, Low stock amber, In stock green, always with text.
- Destructive or irreversible actions (archive, restore, reject, block) use `ConfirmDialog`.
- Admin-only fields and actions are not rendered for Staff (not just disabled), except Approve, which is disabled until the email is verified.

## Mocks

- Development runs against the real server with seeded data (`npm run seed -w @inv/server -- --reset`); there is no mock mode.
- MSW handlers in `src/mocks/handlers/<feature>.ts` are for tests only. They return data that passes the shared DTO schemas. Each feature task adds handlers for its own endpoints.

## Testing

- Vitest + React Testing Library + MSW. Test behaviour, not implementation: forms show field errors, tables send the right query params, Admin-only UI hidden for Staff, optimistic rollback on error.
- Render helper `renderWithProviders` wraps QueryClient, router and direction provider.

## Env (`client/.env.example`)

No variables are required. The Telegram deep link comes from the API, so the client needs no bot settings. The API base is always the relative `/api` (Vite proxy in dev, reverse proxy in production).
