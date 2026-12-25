# 2 · Architecture and tech stack: what, why, and what else you could use

## The shape: a modular monolith

```
┌────────────────────────── one Next.js app (one deploy) ─────────────────────────┐
│                                                                                  │
│  UI (React Server + Client Components)     src/app/**/page.tsx, src/components   │
│        │  calls                                                                  │
│        ▼                                                                         │
│  Server Actions / Route Handlers           src/modules/*/actions.ts, src/app/api │
│   = auth check + input validation (zod) + open a transaction                     │
│        │  calls                                                                  │
│        ▼                                                                         │
│  Domain services (business rules)          src/modules/*/service.ts              │
│   inventory · sales · purchasing · tax · core(numbering, audit)                  │
│        │  pure helpers (no I/O): gst.ts, fefo.ts, state.ts  ← unit tested        │
│        ▼                                                                         │
│  Drizzle ORM → PostgreSQL                  src/db/schema/*, drizzle/*.sql        │
│   constraints, locks, transactions          ← integration tested                 │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Rules that keep it maintainable as it grows to 100+ screens:**

1. **Business rules live only in `src/modules/*/service.ts`.** Never in React components and never in route handlers.
   _If you break this,_ the website form, the Amazon webhook and a future mobile app each reimplement
   "reserve stock" slightly differently, and the three versions drift apart.
2. **Every state change runs inside one DB transaction** passed down as `tx`.
   _If you break this,_ a crash between "insert order" and "reserve stock" leaves an order with no stock reserved.
3. **Pure logic is separated from I/O** (`gst.ts`, `fefo.ts`, `state.ts`), so it can be tested in milliseconds.
4. **Modules talk through function calls, not shared UI.** `sales` calls `inventory.reserveFefo`; it never
   writes to `stock_levels` itself.

### Why not microservices?

Microservices (a separate service and database per module) solve **organisational** scaling: 30 teams
that need to deploy independently. They cost you distributed transactions: "reserve stock" in the
inventory service plus "create order" in the sales service can no longer share one ACID transaction,
so you need sagas, outbox tables and eventual consistency.
For one team, a modular monolith gets ~95% of the benefit. Keep module boundaries clean and you
can extract a service later if you need to. Most successful ERPs (SAP, Odoo, ERPNext) are monoliths at their core.

## Stack decisions

| Layer                  | Chosen                                                         | Why                                                                                            | Alternatives (and when they win)                                                                                                                                      |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language               | **TypeScript** end to end                                      | One language for FE + BE; types shared from DB schema to UI                                    | Java/Spring or C#/.NET (enterprise ERP staples, big teams); Python/Django (ERPNext uses Python/Frappe); Go (high-throughput services)                                 |
| Web framework          | **Next.js 16** (App Router, Server Components, Server Actions) | FE + BE in one deploy; server-rendered data-heavy screens; streaming                           | Separate React SPA + NestJS/Express API (when mobile apps and third parties need a public API first); Remix/React Router; Laravel; Rails                              |
| Database               | **PostgreSQL 18**                                              | ACID transactions, row locks, CHECK constraints, JSONB, mature. ERPs need relational integrity | MySQL (fine, weaker constraints historically); SQL Server/Oracle (enterprise licences); **not** MongoDB for ledgers (multi-document transactions are an afterthought) |
| ORM                    | **Drizzle**                                                    | SQL-like, typed, zero runtime magic; you still think in SQL, which an ERP demands              | Prisma (great DX, less control over locks/raw SQL); Kysely (query builder); raw SQL                                                                                   |
| Migrations             | **drizzle-kit** → versioned `.sql` files in git                | Schema changes are reviewed in PRs and applied by CI/CD                                        | Flyway, Liquibase, Prisma Migrate                                                                                                                                     |
| Auth                   | **Better Auth** (sessions in our Postgres)                     | Self-hosted, no per-user pricing (700 employees!), plugins for SSO/2FA later                   | Auth.js; Clerk/WorkOS/Auth0 (hosted, fast SSO/SAML for enterprises, but cost per user); Keycloak (self-hosted IdP)                                                    |
| Validation             | **zod**                                                        | One schema validates forms, server actions and webhook payloads                                | Valibot, Yup, ArkType                                                                                                                                                 |
| Styling                | **Tailwind CSS v4** + our own tokens                           | Design tokens in one file; no CSS sprawl                                                       | shadcn/ui (copy-in components on Tailwind), MUI/Ant Design (fast dense enterprise UI, heavier)                                                                        |
| Unit/integration tests | **Vitest**                                                     | Fast, TS-native                                                                                | Jest                                                                                                                                                                  |
| E2E tests              | **Playwright**                                                 | Real browsers, traces, parallel, first-class CI                                                | Cypress                                                                                                                                                               |
| CI/CD                  | **GitHub Actions**                                             | Lives next to the code, free minutes, huge marketplace                                         | GitLab CI, CircleCI, Jenkins (self-hosted, legacy enterprises), Buildkite                                                                                             |
| Hosting (app)          | **Vercel** (planned)                                           | Zero-config Next.js, preview deploy per PR                                                     | AWS (ECS/Fargate + RDS), GCP Cloud Run + Cloud SQL, Railway, Render, Fly.io, self-hosted Docker on a VM                                                               |
| Hosting (DB)           | **Neon / managed Postgres** (planned)                          | Branching, backups, pooling                                                                    | AWS RDS/Aurora, Supabase, Crunchy Bridge                                                                                                                              |
| Local infra            | **Docker Compose**                                             | Same Postgres version as prod, one command                                                     | Postgres.app, Homebrew                                                                                                                                                |

## Who does what: FE, BE, DevOps in this repo

| Role                  | Owns                                                                        | Files                                                                                        |
| --------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Frontend**          | Screens, forms, tables, UX, design tokens, accessibility, client-side state | `src/app/**/page.tsx`, `*-form.tsx`, `src/components/**`, `globals.css`                      |
| **Backend**           | Domain rules, data model, transactions, APIs/webhooks, permissions          | `src/modules/**`, `src/db/**`, `src/app/api/**`, `src/lib/{auth,rbac,errors}.ts`             |
| **DevOps / Platform** | CI/CD, environments, secrets, DB migrations in deploys, monitoring          | `.github/**`, `docker-compose.yml`, `drizzle.config.ts`, `playwright.config.ts`, deploy docs |
| **QA**                | Test strategy and E2E suites                                                | `tests/**`, `e2e/**`                                                                         |

In Next.js the FE/BE line runs _through_ a file: a Server Component page is backend code (it queries the DB)
that renders frontend markup. `"use client"` marks where code ships to the browser, and
`import "server-only"` makes the build fail if server code leaks into it.

## Rendering model (Next.js 16 Cache Components)

- The **app shell** (sidebar frame, header) is prerendered static HTML, which loads instantly.
- **User-specific** parts (nav filtered by role, user menu, page data) stream in behind `<Suspense>`.
- ERP data is per-user and must be fresh, so we **don't cache** business data. We read it at request time
  and call `revalidatePath` after mutations.

## Security model

1. `src/proxy.ts`: _optimistic_ redirect if there's no session cookie (cheap, no DB).
2. **Every page** calls `requirePagePermission`, and **every server action** calls `requireActionPermission`.
   Server actions are public POST endpoints: hiding a button is UX, not security.
3. Code checks **permissions**, never role names (`src/lib/rbac.ts`).
4. Webhooks use per-channel API keys stored as SHA-256 hashes and compared in constant time.
5. The database itself enforces invariants (CHECK, UNIQUE, FK) as the last line of defence.
