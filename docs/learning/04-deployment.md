# 4 · Deployment: where, how, and how to switch on CD for this repo

## Options compared

| Option                               | App                              | Database                 | Good for                                              | Trade-off                                                |
| ------------------------------------ | -------------------------------- | ------------------------ | ----------------------------------------------------- | -------------------------------------------------------- |
| **Vercel + Neon** (recommended here) | Vercel Functions (Fluid Compute) | Neon serverless Postgres | Fast start, preview deploy per PR, managed everything | Vendor platform; long-running jobs need Queues/Workflows |
| AWS                                  | ECS Fargate / App Runner         | RDS / Aurora Postgres    | Enterprises already on AWS, VPC/compliance needs      | Much more to configure (VPC, IAM, load balancer, TLS)    |
| GCP                                  | Cloud Run                        | Cloud SQL                | Container-based, scale-to-zero                        | Similar setup effort to AWS                              |
| Railway / Render / Fly.io            | Container                        | Managed Postgres         | Simple PaaS, Docker-friendly                          | Smaller ecosystems                                       |
| Self-hosted                          | Docker on a VM (`next start`)    | Postgres on a VM         | Full control, on-prem ERP installs                    | You own patching, backups, uptime                        |

ERPs are often deployed **on-prem** or in a **private cloud** for data-residency reasons. Next.js
supports that via `next build && next start` in a Docker image (see Next.js "self-hosting" guide).

## Environments

| Env        | Purpose             | Database                                                        |
| ---------- | ------------------- | --------------------------------------------------------------- |
| Local      | development         | Docker Postgres `erp` (port 5433)                               |
| Test       | automated tests     | `erp_test` locally / service container in CI, reseeded each run |
| Preview    | one per PR (Vercel) | a Neon _branch_ per PR (copy-on-write), optional                |
| Production | real users          | managed Postgres with backups + point-in-time recovery          |

## Turning on the `Deploy` workflow

1. **Create the Vercel project**: `vercel link` in the repo (or import the GitHub repo in the Vercel dashboard).
2. **Provision Postgres** (e.g. Neon from the Vercel Marketplace). Copy the connection string.
3. In the Vercel project settings, set env vars: `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL` (your production URL).
4. In GitHub _Settings → Secrets and variables → Actions_, add:
   - `VERCEL_TOKEN` (Vercel → Account settings → Tokens)
   - `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (from `.vercel/project.json` after `vercel link`)
   - `PRODUCTION_DATABASE_URL`
5. _Settings → Environments → production_: add yourself as a required reviewer (manual approval gate).
6. Turn off Vercel's own automatic Git deployments for production if you want GitHub Actions to be
   the single deploy path (keep preview deploys if you like).
7. Seed demo data once: `DATABASE_URL=<prod url> pnpm tsx src/db/seed.ts`. The seed refuses URLs
   containing "prod", so use a demo database name.

## Safe database migrations (zero downtime)

During a deploy, for a short time the **old app version runs against the new schema**. So:

- ✅ Add a nullable column, add a table, add an index (`CREATE INDEX CONCURRENTLY` on big tables)
- ❌ Rename or drop a column in one step: the old code still queries it and crashes

Use **expand → migrate → contract** across releases:

1. Release 1: add `new_col`, write to both columns.
2. Backfill data.
3. Release 2: read from `new_col`.
4. Release 3: drop `old_col`.

## After go-live (production readiness checklist)

- Error tracking (Sentry), uptime check on `/api/health`, log drains
- Daily backups + a _tested_ restore
- Rate limiting on login and webhooks; WAF/firewall rules
- Connection pooling (PgBouncer / Neon pooler) since serverless functions open many connections
- Secrets rotation, least-privilege DB users (app user can't `DROP TABLE`)
