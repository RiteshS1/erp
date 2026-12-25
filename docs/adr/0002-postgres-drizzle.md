# 0002 · PostgreSQL + Drizzle, database-enforced invariants

**Status:** accepted

**Context.** ERP correctness depends on transactions, row-level locking and constraints. Many code paths
(UI, webhooks, scripts, future jobs) write the same tables.

**Decision.** PostgreSQL 18 (native `uuidv7()`, `NULLS NOT DISTINCT`), accessed via Drizzle ORM. Critical
invariants are CHECK/UNIQUE/FK constraints in the schema, not only application code. Migrations
are generated SQL files committed to git and applied by CI/CD.

**Consequences.**

- Invariants hold no matter which code path writes.
- Drizzle stays close to SQL, so locks (`FOR UPDATE`) and raw SQL reports are first-class.
  − Constraint violations must be translated into friendly domain errors (`src/lib/errors.ts`).
  − Developers need real SQL knowledge, which we treat as a feature for an ERP team.
