# Server: Express 5 + Mongoose

REST API under `/api`, the Telegram bot and the mailer, in one Node process. **TypeScript** (strict), ES modules, Node 20+. Dev runs with `tsx watch`; `npm run build` bundles to `dist/` with `tsup` (which also inlines `@inv/shared`, shipped as `.ts` source); `npm run typecheck` runs `tsc --noEmit`.

## Structure

```
server/src/
├── app.ts                # express app: helmet, cookie-parser, json, routes, error handler
├── server.ts             # connect DB, start HTTP, start bot (polling in dev)
├── routes/index.ts       # apiRouter: /health + one `apiRouter.use('/<path>', <feature>Routes)` per feature; mounted at /api in app.ts
├── config/env.ts         # Zod-validated env; import `env` from here, never process.env
├── lib/
│   ├── db.ts             # mongoose connect / disconnect
│   ├── logger.ts         # pino
│   ├── mailer.ts         # nodemailer (Brevo SMTP), MAIL_DRY_RUN logs instead of sending
│   ├── telegram.ts       # grammY bot + sendMessage(chatId, text)
│   ├── tokens.ts         # sign/verify JWT, set/clear auth cookies
│   ├── crypto.ts         # random tokens, sha256, 6-digit codes
│   └── decimal.ts        # Decimal128 <-> number helpers
├── middleware/           # requireAuth, requireRole, validate, rateLimit, upload, errorHandler
├── errors/app-error.ts   # AppError(code, status?, fields?)
└── modules/<feature>/    # auth, telegram, users, categories, suppliers, settings,
    ├── <feature>.model.ts      # products, movements, dashboard
    ├── <feature>.service.ts    # business rules live here
    ├── <feature>.controller.ts # parse req -> call service -> serialize
    ├── <feature>.routes.ts
    ├── <feature>.serializer.ts # doc -> DTO (role-aware)
    └── <feature>.test.ts
```

Every feature router is registered in `src/routes/index.ts`; app.ts only mounts `apiRouter` at `/api`. No CORS: the client is same-origin (Vite proxy in dev, reverse proxy in production).

Request flow: `routes` → `validate(schema)` → `controller` → `service` → `model`. Controllers stay thin: no Mongo queries and no business rules in controllers or routes.

## TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`. No `any`; use `unknown` and narrow. A justified exception needs a comment.
- Request, response and DTO types come from the shared schemas: `type ProductCreate = z.infer<typeof productCreateSchema>`. Never hand-write a type that a shared schema already describes; each schema file already exports its `z.infer` types.
- Mongoose models: define the schema, then `type ProductDoc = HydratedDocument<InferSchemaType<typeof productSchema>>`.
- `req.user` is typed through `src/types/express.d.ts`.
- `@inv/shared` is TypeScript source: import schemas and their inferred types (`ProductDto`, `ProductCreateInput`) directly.
- `npm run typecheck -w @inv/server` must pass before a task is done.

## Validation and contract

- Validate every `body`, `query` and `params` with the matching schema from `@inv/shared` via `validate({ body, query, params })`. Never read `req.body` fields that the schema didn't validate; use the parsed values the middleware puts back on `req`.
- Every response goes through a serializer that returns the shared DTO shape. Never `res.json(doc)` a Mongoose document.
- Serializers convert `Decimal128` to number, `_id` stays `_id` (string), dates are ISO strings.
- Serializers take the caller's role and **omit** Admin-only fields for Staff (`costPrice`, `unitCost`, `stockValueAtCost`, `receivedValue`, `profit`).

## Errors

- Throw `new AppError('INSUFFICIENT_STOCK')`; the HTTP status comes from the shared code map. Add `fields` for form errors: `new AppError('DUPLICATE_SKU', { fields: { sku: 'این کد قبلاً ثبت شده است' } })`.
- The error handler turns Zod errors into `VALIDATION_ERROR` with Persian field messages, Mongo duplicate-key errors (11000) into the matching `DUPLICATE_*` code, and anything unknown into 500 without leaking details.
- `message` is always Persian; keep the code → message map in `errors/messages.fa.ts`.

## Auth

- `requireAuth` reads the `access_token` cookie, verifies it, loads the user, and refuses anyone whose status is not `active` (403 `ACCOUNT_PENDING` / `ACCOUNT_REJECTED`). Sets `req.user`.
- `requireRole('admin')` after `requireAuth` for Admin routes. Check roles on the server even if the UI hides the button.
- Cookies via `lib/tokens.ts` only: `HttpOnly`, `SameSite=Strict`, `Secure` when `NODE_ENV=production`; refresh cookie `Path=/api/auth/refresh`.
- Hash with bcrypt (cost ≥ 10). Store only hashes of OTP codes, deep-link tokens, verify and reset tokens.
- Rate-limit every public auth route (`express-rate-limit`).

## Database

- Mongoose models use `timestamps: true`. Quantities are `Decimal128`; money is integer Toman.
- Case-insensitive uniqueness uses a collation index (`{ locale: 'en', strength: 2 }`); queries that rely on it pass the same collation.
- Every list query for products and suppliers filters `isArchived: false` unless it is an `/archived` route.
- Pagination: `skip/limit` with `countDocuments` on the same filter; return `{ items, page, limit, total, totalPages }`.
- Use aggregation pipelines for counts and dashboard figures, not loops over documents.

## Stock movements (most important rule)

- `movements.service.ts` exports `applyMovement(productId, type, change, meta, actor)`. It is the **only** code that writes `Product.quantity`.
- First the conditional, atomic single-document `findOneAndUpdate` with `$inc` (for decreases also `quantity: { $gte: -change }` and `isArchived: false`), returning the new document; then insert the movement with `quantityBefore/After`, `unitPrice`, `unitCost`, `createdBy`.
- If the movement insert fails, apply the opposite `$inc` to undo the quantity change, then rethrow. This compensation keeps "quantity = sum of movements"; test it.
- No match → `INSUFFICIENT_STOCK` or `PRODUCT_ARCHIVED`. Never read-then-write quantity outside the atomic update.
- Low-stock alerts run **after** the movement is saved, fire-and-forget, errors logged only.

## Telegram bot and mail

- One grammY bot instance in `lib/telegram.ts`. Long polling when `TELEGRAM_MODE=polling` (dev), webhook at `/api/telegram/webhook` with secret-token check in production.
- Bot handlers only parse the update and call a service (`otp.service`); no business logic in handlers.
- Bot messages are Persian. Sending failures are logged and never thrown into a request.
- Mail goes through `lib/mailer.ts` templates (`sendVerificationEmail`, `sendResetEmail`). With `MAIL_DRY_RUN=true`, log the link instead of sending.

## Images

- `upload` middleware: Multer memory storage, 2 MB, jpg/png/webp only (`INVALID_IMAGE`).
- sharp resizes to max 800 px wide and writes webp to `uploads/products/<productId>.webp`; served statically at `/uploads`.

## Routing gotchas

- Declare `/products/archived`, `/products/next-sku` and `/suppliers/archived`, `/suppliers/options` **before** `/:id` routes.
- Express 5 forwards rejected promises to the error handler; do not wrap handlers in try/catch just to call `next`.

## Testing

- Vitest + Supertest against `createApp()`; MongoDB via `MongoMemoryServer` (standalone, like production).
- Each test file seeds what it needs with factories in `test/factories.ts`; factories create quantity through `applyMovement`, never directly.
- Must-test rules: concurrency on ship, kg precision, role-based field stripping, archived guards, alert crossing logic, token and OTP expiry.
- Stub `lib/telegram.ts` and `lib/mailer.ts` in tests and assert on calls.

## Seed data

Every feature ships with seed data for its models, so each page shows realistic data while it is being built.

- `src/seed/run.ts` runs the seeders in `src/seed/<feature>.seed.ts` in dependency order (users → catalog → products → movements → archive). `npm run seed -- --reset` drops the dev database first; `--only=<name>` runs one seeder; `--size=large` (from 06) generates 10k products and 100k movements for performance checks.
- Refuses to run when `NODE_ENV=production`. `seed:admin` is separate and is the only seed meant for production.
- **Idempotent:** upsert by natural unique keys (email, category title, supplier name, SKU). Running twice changes nothing.
- **Through services, not raw inserts,** so seeds follow the same rules as the app. Quantity comes only from `applyMovement`, with movements inserted in `occurredAt` order so `quantityBefore`/`quantityAfter` stay consistent.
- Fixtures are hand-written Persian data in `src/seed/data/*.ts` (Latin SKUs and phone digits). Any randomness uses a fixed-seed generator so output is the same on every run.
- `lib/telegram.ts` and `lib/mailer.ts` are stubbed while seeding: no alerts, notices or emails are sent.
- Seed users share the password from `SEED_USER_PASSWORD`.

## Env (`server/.env.example`)

`NODE_ENV, PORT, MONGO_URI, APP_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_MODE, TELEGRAM_WEBHOOK_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_DRY_RUN, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, SEED_USER_PASSWORD`
