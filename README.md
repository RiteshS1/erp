# Custom ERP

A multi-channel, multi-warehouse ERP covering sales, inventory, purchasing and administration.
I built it while learning how to set up roles, day-to-day operations and role-based access control (RBAC)
in business software.

It works as a template. A setup form asks for an industry, a company name, a brand colour and a role, then
creates a separate company with its own products, stock, customers and order history. You can switch between
the seven roles to see how the same business looks from each desk. The landing page explains what an ERP does
with an illustrated warehouse in which you can move one order through every department.

[![CI](https://github.com/RiteshS1/erp/actions/workflows/ci.yml/badge.svg)](https://github.com/RiteshS1/erp/actions/workflows/ci.yml)

**Live demo: [erp-pi-topaz.vercel.app](https://erp-pi-topaz.vercel.app)**. All data in it is fictional, and anyone can change
it, so do not enter anything real.

## Features

| Module              | Highlights                                                                                                                                          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Company setup**   | Five industry templates, white labelling (name, colour, vocabulary), an approval limit per company, data isolated per company                       |
| **Roles**           | Seven roles with separation of duties, a short brief for each role, and a role switcher in demo companies                                           |
| **Sales**           | One order queue for six channels, stock reserved by earliest expiry, GST (CGST and SGST, or IGST), price ceiling check                              |
| **Marketplace API** | `POST /api/channels/:code/orders` with API keys, validation and idempotent retries                                                                  |
| **Inventory**       | Stock ledger that the database keeps append-only, batch or lot tracking, reservations, transfers with an in-transit state, adjustments with reasons |
| **Purchasing**      | Approval above the limit by a second person, reorder suggestions in whole cases, partial deliveries, over-receipt blocked                           |
| **Lists**           | Search as you type, filters and pages kept in the URL, `/` to search a list, `⌘K` to find anything                                                  |
| **Platform**        | Append-only audit log, gap-free document numbers, dashboard figures computed in SQL                                                                 |

Accounting, payroll and manufacturing are out of scope. Prices are in rupees and tax follows Indian GST.

## How companies and roles work

- Every business table carries a `company_id`. Services and queries take the acting user, and records of
  another company behave as if they do not exist. Integration and browser tests cover this.
- A role is a set of permissions defined in `src/lib/rbac.ts`. Pages and server actions check the permission;
  hiding a button is only a convenience.
- Industry templates live in `src/db/packs/`, and their vocabulary and defaults in `src/lib/industries.ts`. To
  add an industry, add an entry to both and to the `industry` enum, then generate a migration.
- Switching roles without a password works only in companies marked as demo.

## Run it locally

Requirements: Node 24+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env.local
pnpm db:up            # Postgres 18 in Docker on port 5433 (+ erp_test database)
pnpm db:migrate
pnpm db:seed          # demo company, users, stock
pnpm dev              # http://localhost:3000
```

Open http://localhost:3000 and choose **Set up your company**, or **Open the sample company** to look around
Aurora Consumer Goods, a fictional snacks and home care business. To sign in to it by hand, use
`admin@aurora.test` (or `ops@`, `warehouse@`, `sales@`, `purchasing@`, `finance@`, `viewer@`) with the
password `Aurora@2026!`.

Push a marketplace order:

```bash
curl -X POST http://localhost:3000/api/channels/AMZ/orders \
  -H "x-api-key: demo-amz-key-0000000000000000" -H "content-type: application/json" \
  -d '{"externalRef":"402-0000001","shipTo":{"name":"Riya","line1":"12 MG Road","city":"Pune","stateCode":"27","pincode":"411001"},"lines":[{"sku":"SNK-CHIP-150","qty":2}]}'
# run it twice: 201 Created, then 200 with the same order (idempotent)
```

## Deployment

The live demo runs on Vercel with a Neon database. Pull requests are tested by GitHub Actions; a merge to `main`
is built and deployed by Vercel.

- `vercel.json` sets the region, next to the database, and the build command: `next build`, then `pnpm release`.
- `pnpm release` applies pending migrations and installs the sample company if it is missing. It runs only for
  production deployments and never changes existing data.
- To host your own copy, import the repository in Vercel, add a Neon database (PostgreSQL 18, Singapore) from
  the Storage tab, and set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`. For another region,
  change `regions` in `vercel.json`.
- `pnpm db:seed` erases the database it runs against and refuses any that is not local.

## Scripts

| Command                                         | Does                                   |
| ----------------------------------------------- | -------------------------------------- |
| `pnpm dev` / `build` / `start`                  | Next.js                                |
| `pnpm lint` · `format` · `typecheck`            | Code quality                           |
| `pnpm test`                                     | Unit tests (Vitest)                    |
| `pnpm test:integration`                         | Services against real Postgres         |
| `pnpm test:e2e`                                 | Playwright end-to-end (builds the app) |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Drizzle migrations & DB browser        |

## Project layout

```
src/
  app/                  routes (UI pages, server actions wiring, API routes)
  components/           design system (ui/), illustrations (art/), public pages (marketing/) and app shell
  modules/<domain>/     business logic: service.ts (rules), queries.ts (reads), actions.ts (server actions)
  db/schema/            Drizzle tables (the data model)
  lib/                  env, auth, rbac, money, errors
tests/integration/      Vitest + Postgres
e2e/                    Playwright
drizzle/                generated SQL migrations (reviewed in PRs)
.github/workflows/      CI
```
