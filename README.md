# Godown

_Godown is the Indian word for a warehouse._

A multi-channel, multi-warehouse **ERP for a mid-size FMCG / e-commerce company**, built as a
learning project to show _how real ERP software is designed, tested and shipped_.

> Demo company (made up): **Aurora Consumer Goods** (~700 employees) sells snacks, beverages, personal
> and home care through distributors, supermarkets, its own website, Amazon/Flipkart and its own stores,
> from 5 warehouses, with Indian GST.

[![CI](https://github.com/RiteshS1/erp/actions/workflows/ci.yml/badge.svg)](https://github.com/RiteshS1/erp/actions/workflows/ci.yml)

## What it does today

| Module                      | Highlights                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sales**                   | One order queue for 6 channels · `draft → confirmed → packed → shipped → delivered` state machine · FEFO stock reservation with per-channel shelf-life rules · GST (CGST+SGST / IGST) · MRP guard |
| **Marketplace integration** | `POST /api/channels/:code/orders`: API-key auth, zod validation, **idempotent** retries                                                                                                           |
| **Inventory**               | Append-only stock ledger · batch & expiry tracking · reservations · inter-warehouse transfers with in-transit state · adjustments with reasons · stock on hand with expiry warnings               |
| **Purchasing**              | POs with ₹1 lakh approval threshold and separation of duties · reorder suggestions in whole cases · GRNs with batch/expiry, partial deliveries, over-receipt blocked                              |
| **Platform**                | Role-based access (7 roles, separation of duties) · audit log · gap-free document numbers · dashboard KPIs in SQL                                                                                 |

## Learn from this repo

Start here, in order:

1. [What an ERP is and how a company uses this one](docs/learning/01-what-is-an-erp.md)
2. [Architecture & tech stack: why, and the alternatives](docs/learning/02-architecture-and-stack.md)
3. [CI/CD with GitHub Actions, line by line](docs/learning/03-ci-cd-github-actions.md)
4. [Deployment options and safe migrations](docs/learning/04-deployment.md)
5. [Data-integrity patterns (and what breaks without them)](docs/learning/05-data-integrity-patterns.md)
6. [Testing strategy](docs/learning/06-testing-strategy.md)

**Preparing for an interview?** The [interview guides](docs/interview) cover Docker, PostgreSQL and SQL, ORM and
Drizzle, CI/CD, and one click from browser to database, with questions and answers.

The look and wording of the app follow the [design system](docs/design.md).

Decisions are recorded as [ADRs](docs/adr), and upcoming work is in the [roadmap](docs/roadmap.md).
The git history is meant to be read too: one task per commit, in [Conventional Commits](https://www.conventionalcommits.org) style.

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
  db/schema/            Drizzle tables — the data model
  lib/                  env, auth, rbac, money, errors
tests/integration/      Vitest + Postgres
e2e/                    Playwright
drizzle/                generated SQL migrations (reviewed in PRs)
.github/workflows/      CI and CD
docs/                   learning guides, ADRs, roadmap
```
