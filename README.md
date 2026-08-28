# Smart Hosiery Inventory

Production-oriented inventory intelligence MVP for a hosiery and undergarment business, including auditable imports, calculations, forecasting, alerts, purchase planning, and a deterministic Inventory Copilot.

## Stack

- Next.js 16 App Router and TypeScript
- Tailwind CSS 4 and shadcn/ui
- Prisma ORM 6 with PostgreSQL (Neon in production)
- ExcelJS streaming reader for large daily workbooks
- `read-excel-file` for multi-sheet master workbooks
- Streaming CSV ingestion for future daily client exports
- Pino structured logging and Vitest

The application uses pooled PostgreSQL connections at runtime and a direct connection for Prisma migrations.

## Setup

```bash
npm install
copy .env.example .env.local
npm run db:deploy
npm run db:seed
npm run dev
```

Update `.env.local` with the database URLs and two source paths:

```env
DATABASE_URL="postgresql://user:password@pooler-host/database?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://user:password@direct-host/database?sslmode=require"
MASTER_WORKBOOK_PATH="C:/path/to/smart_hosiery_inventory_dummy_data.xlsx"
DAILY_WORKBOOK_PATH="C:/path/to/hosiery_daily_sales_12_months_500_skus.xlsx"
IMPORT_MAX_FILE_SIZE_MB="100"
LOG_LEVEL="info"
```

Environment files are ignored. `.env.example` contains no secrets. Use the pooled URL for application traffic and the unpooled URL for migrations.

## Importing data

Import both configured files:

```bash
npm run import:data
```

Import one source or explicitly replace its imported history:

```bash
npm run import:data -- --target=master
npm run import:data -- --target=daily
npm run import:data -- --target=daily --replace
```

Paths can be supplied without editing `.env`:

```bash
npm run import:data -- --master="C:/data/master.xlsx" --daily="C:/data/daily.xlsx"
```

The master workbook must be imported before daily sales. The web interface is available at `/imports`.

## Import guarantees

- Server-side extension and configurable size checks
- SHA-256 duplicate detection
- Exact required-sheet and required-column validation
- Sanitized text and typed number/date conversion
- Business dates normalized to UTC midnight without timezone drift
- Unique SKU/date and SKU/month database constraints
- Referential validation against the product and supplier masters
- Atomic daily replacement/import transaction
- Batched inserts for the 182,500-row daily dataset
- Structured progress and error logs
- Import status, counts, warnings, errors, checksum, and timestamps
- Temporary upload files removed after processing

`Embedded_Demand_Band` is stored as evaluation-only metadata on the SKU. The daily copy is deliberately ignored and must never be supplied to forecasting models.

## Database organization

The schema separates:

- Catalogue: category, gender segment, brand, product, SKU variant, size, and colour
- Supply: suppliers and SKU supplier assignments
- History: daily sales, returns, monthly history, inventory snapshots, and stock movements
- Purchasing: purchase orders and line items
- Intelligence: metric snapshots, forecasts, recommendations, and alerts
- Operations: inventory policies, import batches, and import issues

Original workbook SKU and supplier identifiers are preserved as unique external identifiers.

## Current verified dataset

- 500 SKUs
- 8 suppliers
- 6,500 monthly SKU records
- 500 current inventory snapshots
- 182,500 daily SKU observations
- 505 date/SKU return records
- Daily coverage from 2025-08-28 through 2026-08-27

## Verification

```bash
npm test
npm run lint
npm run build
npm run db:status
npm run audit:acceptance
npm run test:e2e
```

Run the complete local release gate with:

```bash
npm run verify
```

The Playwright suite uses the configured synthetic master workbook to verify checksum-based duplicate protection, then covers the dashboard, inventory filtering, SKU forecasts and recommendations, alerts, purchase planning, and Copilot in Chromium.

Unit tests cover header, date, text, and numeric validation. The integration suite reconciles PostgreSQL counts and verifies checksum-based duplicate prevention when a database and configured source workbook are available.

## Inventory calculations and recommendations

Generate a fresh metric snapshot and deterministic recommendations:

```bash
npm run calculate:inventory
```

The calculation service uses auditable formulas:

- Average daily sales = total net units / observed daily records
- Demand variability = population standard deviation of daily net units
- Service factor = inverse standard-normal CDF of the desired service level
- Safety stock = service factor × safety-stock multiplier × demand variability × √lead days
- Reorder point = ceiling(average daily sales × lead days + safety stock)
- Target stock = ceiling(average daily sales × target days + safety stock)
- Recommended quantity = max(0, target stock − current stock − incoming purchase-order quantity)
- Days of cover = current stock / average daily sales; zero demand is stored as no measurable cover rather than an artificial large number
- Return rate = returned units / gross units sold
- Sell-through = net units sold / (net units sold + current stock)
- Inventory turnover = net cost of goods sold / average inventory value

Status precedence is `STOCKOUT`, `DEAD_STOCK`, `EXCESS_STOCK`, `REORDER_NOW`, `LOW_STOCK`, then `HEALTHY`. Movement classification uses annualized inventory turnover: at least 12 turns is fast-moving, at least 6 is medium-moving, lower positive turnover is slow-moving, and no recent sale beyond the configured threshold is non-moving.

Recommendation rules cover stockout, reorder, low stock, excess stock, dead stock, ±20% recent demand shifts, return rates of at least 10%, and supplier on-time performance below 92%. Every recommendation stores severity, action, reason, supporting metrics, quantity, generation time, and workflow status. Recommendations never create or transmit purchase orders automatically.

## Forecasting and operational workflows

Refresh the explainable 7-, 30-, and 90-day forecasts and current operational alerts:

```bash
npm run generate:intelligence
```

Forecasts combine recency-weighted demand, weekday seasonality, and 14-day momentum. Evaluation uses a chronological holdout and persists MAE, RMSE, and WAPE. The embedded demand band remains evaluation-only and is never a model input.

- `/alerts` filters alerts and supports review and resolution.
- `/purchasing` groups recommendations by supplier and creates local draft purchase orders after explicit selection. Nothing is sent externally.
- `/copilot` answers supported business questions from live calculated metrics through a replaceable provider interface.

## Phase boundaries

Phases 1–6 are complete: discovery; import/database foundation; calculations and recommendations; dashboard and inventory exploration; forecasts, alerts, purchase planning and Copilot; and the final automated release gate.

## Architecture

- `src/app`: App Router pages, route handlers, server actions, loading/error boundaries
- `src/components`: reusable shadcn/ui compositions, tables, charts, filters, and Copilot UI
- `src/server/imports`: file validation, typed conversion, batching, transactions, and duplicate protection
- `src/server/inventory`: reusable formulas, calculation persistence, and explorer queries
- `src/server/forecasting`: provider-independent statistical forecasting
- `src/server/recommendations`: deterministic recommendation rules
- `src/server/intelligence`: forecast and alert orchestration
- `src/server/copilot`: provider contract and deterministic implementation
- `prisma`: normalized PostgreSQL schema, migrations, and seed policy
- `tests`: unit/integration tests plus the Playwright acceptance journey

## Operational sequence

After importing or replacing source data, run calculations before intelligence generation:

```bash
npm run import:data
npm run calculate:inventory
npm run generate:intelligence
npm run verify
```

## Production deployment

The Vercel project uses the managed Neon integration. Provision or connect PostgreSQL first, verify that `DATABASE_URL` and `DATABASE_URL_UNPOOLED` exist in Vercel, then deploy the committed migration with `npm run db:deploy`. Import and calculation jobs are intentionally run out of band rather than during a Vercel build.

The public MVP has no enabled authentication. It exposes synthetic inventory data only; do not import confidential or personal data without adding authentication and authorization at the existing server-action and route-handler boundaries.
