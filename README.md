# Custom ERP

A multi-channel, multi-warehouse ERP covering sales, inventory, purchasing and administration.
I built it while learning how to set up roles, day-to-day operations and role-based access control (RBAC)
in business software.

The demo company, Aurora Consumer Goods, is fictional: it sells through distributors, supermarkets, its own
website, marketplaces and its own stores, from five warehouses, under Indian GST.

[![CI](https://github.com/RiteshS1/erp/actions/workflows/ci.yml/badge.svg)](https://github.com/RiteshS1/erp/actions/workflows/ci.yml)

## Features

| Module                      | Highlights                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sales**                   | One order queue for 6 channels · `draft → confirmed → packed → shipped → delivered` state machine · FEFO stock reservation with per-channel shelf-life rules · GST (CGST+SGST / IGST) · MRP guard |
| **Marketplace integration** | `POST /api/channels/:code/orders`: API-key auth, zod validation, **idempotent** retries                                                                                                           |
| **Inventory**               | Append-only stock ledger · batch & expiry tracking · reservations · inter-warehouse transfers with in-transit state · adjustments with reasons · stock on hand with expiry warnings               |
| **Purchasing**              | POs with ₹1 lakh approval threshold and separation of duties · reorder suggestions in whole cases · GRNs with batch/expiry, partial deliveries, over-receipt blocked                              |
| **Platform**                | Role-based access (7 roles, separation of duties) · audit log · gap-free document numbers · dashboard KPIs in SQL                                                                                 |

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

On the sign-in page, click a role to open the demo as that person. Or sign in by hand (password `Aurora@2026!`): `admin@`, `ops@`, `warehouse@`, `sales@`, `purchasing@`,
`finance@`, `viewer@` + `aurora.test`. Each role sees a different app.

Push a marketplace order:

```bash
curl -X POST http://localhost:3000/api/channels/AMZ/orders \
  -H "x-api-key: demo-amz-key-0000000000000000" -H "content-type: application/json" \
  -d '{"externalRef":"402-0000001","shipTo":{"name":"Riya","line1":"12 MG Road","city":"Pune","stateCode":"27","pincode":"411001"},"lines":[{"sku":"SNK-CHIP-150","qty":2}]}'
# run it twice: 201 Created, then 200 with the same order (idempotent)
```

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
  components/           design system (ui/) and app shell
  modules/<domain>/     business logic: service.ts (rules), queries.ts (reads), actions.ts (server actions)
  db/schema/            Drizzle tables (the data model)
  lib/                  env, auth, rbac, money, errors
tests/integration/      Vitest + Postgres
e2e/                    Playwright
drizzle/                generated SQL migrations (reviewed in PRs)
.github/workflows/      CI and CD
```
