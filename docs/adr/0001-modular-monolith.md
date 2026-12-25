# 0001 · Modular monolith on Next.js

**Status:** accepted

**Context.** One small team is building an ERP whose modules (sales, inventory, purchasing, finance) share
data heavily and need multi-module ACID transactions (confirming an order touches sales and inventory).

**Decision.** A single Next.js application and a single PostgreSQL database. Code is split into domain
modules under `src/modules/<domain>` with a strict layering: UI → actions → services → DB.
Modules call each other's service functions, never each other's tables directly.

**Consequences.**

- One deploy, one transaction boundary, simple local setup, fast feature delivery.
- Boundaries are clean enough to extract a service later (e.g. a high-volume order-ingest service).
  − All modules scale together; a heavy report can affect order entry (mitigation: read replicas, background jobs).
  − Discipline is required to keep module boundaries; there is no network to enforce them.
