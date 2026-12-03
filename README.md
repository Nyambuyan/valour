# VALOUR — Minimalist Streetwear & Fashion E-Commerce

Full-stack minimalist streetwear and contemporary fashion e-commerce application built with **Next.js App Router**, **TypeScript (strict mode)**, **Tailwind CSS**, **PostgreSQL**, **Prisma ORM**, **Zod**, and **Zustand**.

All product pricing is in **Mongolian Tugrik (MNT)** and the UI supports **Mongolian (`mn`)** and **English (`en`)**.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, `proxy.ts`, Cache Components)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4
- **Database & ORM:** PostgreSQL + Prisma ORM (`@prisma/client`)
- **Validation:** Zod v4
- **Client State:** Zustand v5
- **Design:** "Valour — Store Website" canvas (Archivo, DM Mono, Instrument Serif; styles in `src/app/valour.css`)

---

## Project Architecture

```text
├── prisma/
│   └── schema.prisma              # PostgreSQL datasource, Prisma generator, core enums
├── public/                        # Static assets
├── src/
│   ├── app/
│   │   ├── (shop)/                # Customer storefront route group (/, /products, ...)
│   │   ├── (admin)/admin/         # Server-protected admin route group (/admin/...)
│   │   ├── api/                   # REST / Route Handlers (/api/health, /api/admin/health)
│   │   ├── globals.css            # Tailwind CSS v4 design tokens
│   │   ├── layout.tsx             # Root layout
│   │   ├── error.tsx              # Global error boundary
│   │   └── not-found.tsx          # Global 404 UI
│   ├── components/
│   │   ├── ui/                    # Atomic UI primitives (Button, Badge, Card, Empty/Error/Loading)
│   │   ├── shared/                # Cross-cutting components (PriceDisplay, LocaleSwitcher, PageHeader)
│   │   ├── layout/                # StorefrontShell and AdminShell
│   │   ├── storefront/            # Customer storefront domain components
│   │   └── admin/                 # Admin dashboard domain components
│   ├── config/                    # Env validation (client & server-only) and i18n dictionary
│   ├── constants/                 # Store, route, and auth constants
│   ├── db/                        # Server-only Prisma singleton, transactions, DB health check
│   ├── hooks/                     # Client React hooks (useLocale, useMounted)
│   ├── lib/
│   │   ├── auth/                  # Server-only session & RBAC authorization guards
│   │   └── utils/                 # Pure utilities (cn, MNT currency formatter, API responses)
│   ├── schemas/                   # Zod validation schemas (env, pagination, IDs, MNT amounts)
│   ├── services/                  # Business logic layer & domain error classes
│   ├── stores/                    # Zustand client stores (UI preferences, cart references)
│   ├── types/                     # Strict TypeScript interfaces & API contracts
│   └── proxy.ts                   # Next.js 16 request proxy (security headers)
├── .env.example                   # Environment variable template
├── next.config.ts
├── tsconfig.json
└── package.json
```

### Architectural Principles

1. **Strict Layer Separation:** Route Handlers validate inputs with Zod and delegate business logic to `src/services/`, which coordinate PostgreSQL operations via `src/db/`.
2. **Server-Only Secrets & Auth:** `src/config/env.server.ts`, `src/db/`, `src/lib/auth/`, and `src/services/` import `server-only` to guarantee database credentials, `AUTH_SECRET`, and QPay credentials never enter browser bundles.
3. **Never Trust Client Authority:** Cart state in Zustand holds only `{ productId, variantId, quantity }`. Prices, discounts, stock quantities, and user roles are always resolved authoritatively on the server.
4. **Fail-Closed Admin Boundary:** Both `(admin)/admin/layout.tsx` and `/api/admin/*` enforce server-side session and `ADMIN` role verification.

---

## Local Setup Instructions

### 1. Prerequisites

- Node.js `>= 20.19` (or `>= 22.13` / `23.x`)
- PostgreSQL `15+` running locally or via Docker/managed database

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your PostgreSQL, authentication, and QPay credentials:

```bash
cp .env.example .env
```

Required server variables (never prefix with `NEXT_PUBLIC_`):
- `DATABASE_URL` — PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST:5432/DB_NAME?schema=public`)
- `AUTH_SECRET` — Cryptographically random secret (minimum 32 characters)
- `QPAY_BASE_URL`, `QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE`, `QPAY_WEBHOOK_SECRET` — Server-side QPay gateway credentials

Public variables:
- `NEXT_PUBLIC_APP_NAME` — Brand name displayed in metadata
- `NEXT_PUBLIC_APP_URL` — Public site URL
- `NEXT_PUBLIC_DEFAULT_LOCALE` — Default UI locale (`mn` or `en`)

### 4. Create the Database Schema & Seed Demo Data

```bash
npm run db:migrate   # applies prisma/migrations to DATABASE_URL
npm run db:seed      # resets all tables and loads the Valour demo catalogue
```

The seed (`prisma/seed.ts`, data in `prisma/data/catalog.ts`) creates the three wardrobes
(Gorpcore, Old Money, Street), Drop 005 (live) and Drop 006 (upcoming), 12 products with
3 colours each and 132 size/colour variants, two coupons (`WELCOME10`, `ALTITUDE20K`), demo
users and reviews. **It deletes existing rows first — never run it against production.**
`npm run db:reset` drops the database, re-applies migrations and re-seeds.

### Authentication

Auth.js (NextAuth v5) with email/password and optional Google sign-in.

- **Demo logins** — after `npm run db:seed`: `admin@valour.mn` (ADMIN) and the three
  `@example.com` customers. Their passwords are `SEED_ADMIN_PASSWORD` /
  `SEED_CUSTOMER_PASSWORD` in your `.env`.
- **Emails** (verification, password reset) go through Resend when `RESEND_API_KEY` is set.
  Without it, on localhost, they are printed to the server console so you can click the links.
- **Google** — set `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`; redirect URI
  `<APP_URL>/api/auth/callback/google`. The button is hidden until both are set.
- **Sessions** are encrypted JWTs in an HTTP-only cookie. Role, block status and revocation
  are re-checked against the database on every request (`src/lib/auth/session.ts`); a
  password reset signs out every device.
- **Rate limits** (login 5/15 min per IP+email, signup, reset) are in-memory — use a shared
  store such as Upstash Redis when running more than one server instance.

### Cart

- The browser keeps only `{ productId, variantId, quantity }` and a promo code. Every name,
  price, stock limit and discount comes from `priceCartAction` → `services/cart.service.ts`.
- Guests' bags live in localStorage; signed-in bags are saved to the `Cart` table and follow
  the customer across devices. A guest bag is merged in on sign-in and cleared on sign-out.
- Quantities are clamped to stock; sold-out or withdrawn lines block checkout until removed.
- Coupons (`WELCOME10`, `ALTITUDE20K` in the seed) check active dates, minimum spend, total
  and per-customer limits; code attempts are rate-limited per IP. Rules live in
  `src/lib/pricing/cart-math.ts` and are unit-tested.

### Checkout & payments

- `/checkout` (guests welcome): contact → address (Ulaanbaatar districts or aimag) → delivery
  method → review. Delivery rates and VAT live in `src/config/checkout.ts`; prices include 10%
  VAT. Pre-order pieces charge only their deposit; the balance is stored on the order.
- Placing an order re-prices the bag, **reserves stock atomically** (the last unit can't sell
  twice), claims the coupon, snapshots items and logs the sale, then opens a 20-minute QPay
  invoice. Unpaid orders expire and return stock + coupon (on checkout activity and via the
  daily cron `/api/cron/expire-orders`, protected by `CRON_SECRET`).
- Payment is only ever confirmed by asking QPay (`/payment/check`) — from page polling or the
  signed callback `/api/payments/qpay/callback`. Customers and admins get emails when paid.
- **QPay**: set `QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE` (and `QPAY_WEBHOOK_SECRET`).
  Without them, a **test gateway** with a "Simulate payment" button is used locally and in tests;
  a deployed site shows "online payment is being set up" unless `PAYMENTS_TEST_MODE=true`
  (staging only — never on the live store).
- Orders: `/orders/VLR-…` (owner, admin, or the emailed tracking link) and the account page.

### Admin

Sign in as an admin (e.g. `admin@valour.mn`) and open `/admin`.

- **Products** (`/admin/products`): search by name, style code or SKU; create, edit, archive
  or delete products. The editor covers MN/EN copy, slug and style code, price and
  compare-at price, pre-order deposit, category / wardrobe / drop / tags, colours with up to
  8 images each (drag & drop), sizes with presets, a colour × size stock grid, and the detail
  rows shown on the product page. Saves are validated with Zod on the server, stock changes
  are written to `InventoryLog`, and the storefront cache refreshes immediately.
- **Images** are stored on Cloudinary when `CLOUDINARY_*` is set, otherwise in `./uploads`
  (development only). Only JPEG/PNG/WebP/AVIF up to 8 MB are accepted, checked by file content.
- **Access**: every admin page, action and API route checks the ADMIN role itself (a layout
  check alone does not protect a page's data in Next.js).

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
- Storefront shell: `/`
- Protected admin boundary: `/admin`
- Health check API: `/api/health`
- Protected admin health API: `/api/admin/health` (returns `401 Unauthorized` without a verified admin session)

---

## Testing

```bash
createdb fashion_store_test   # once — tests never touch your dev database
npx playwright install chromium   # once — browser for end-to-end tests
npm test             # unit + integration (Vitest), ~5 s
npm run test:e2e     # end-to-end (Playwright): builds the app, serves it on :3200
npm run test:all     # both
```

- **Unit** (`test/unit`): listing-URL parsing, filters, MNT formatting, Zod schemas (auth,
  admin product, image URL allowlist), upload sniffing, rate limiting.
- **Integration** (`test/integration`): real services against the test database — catalogue
  filters/sorting/facets, typo-tolerant search, the full auth lifecycle (register, verify,
  reset, session revocation), admin product saves (SKUs, inventory ledger, order-history
  protection), wishlist.
- **End-to-end** (`test/e2e`, desktop + mobile): browse → filter → product → add to bag,
  search, registration and sign-in, admin access control (including that no admin data
  reaches non-admins) and creating → publishing → deleting a product with an image upload.

The test database is migrated with `prisma migrate deploy` and re-seeded before each run
(`npm run db:test:reset`). It uses `TEST_DATABASE_URL`, or `DATABASE_URL` with `_test`
appended, and refuses any database whose name doesn't end in `_test`. E2E sign-ins use
`SEED_ADMIN_PASSWORD` / `SEED_CUSTOMER_PASSWORD` from `.env`.

## Verification Commands

```bash
npm run typecheck   # Generates Next.js route types and runs tsc --noEmit
npm run lint        # Runs ESLint (Next.js core-web-vitals + TypeScript rules)
npm run build       # Production build verification
npm run db:validate # Validates prisma/schema.prisma
npm test            # Vitest unit + integration tests
npm run test:e2e    # Playwright end-to-end tests
```
