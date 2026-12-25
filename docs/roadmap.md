# Roadmap

Phases are ordered by business value. Each phase is a set of PRs, each PR a set of task commits.

## ✅ Phase 1 · Foundation

Schema, auth + RBAC, design system, app shell, dashboard, CI/CD, test pyramid.

## ✅ Phase 2 · Sell from shared stock

Multi-channel sales orders, FEFO reservations, shipping, idempotent marketplace webhook.

## ✅ Phase 3 · Inventory & master data screens

Stock on hand by warehouse/batch, transfers UI, movement ledger, adjustments, product/warehouse/partner screens.

## ✅ Phase 4 · Procure-to-pay

PO creation from low-stock suggestions, approval threshold (₹1 lakh, finance approves), GRN with batch/expiry capture, partial receipts.

## Phase 5 · Finance

GST tax invoices from shipped orders, credit notes for returns, customer receivables with ageing, supplier bills with 3-way match,
double-entry general ledger with automatic postings (sale, COGS, receipt), credit limits on B2B orders, trial balance / P&L.

## Phase 6 · AI that does work (late-2026 relevant)

- **Document inbox:** upload a supplier invoice PDF → AI extracts lines → matched against PO + GRN → a human approves the differences.
- **Ask the ERP:** natural-language questions answered by _read-only, permission-scoped_ SQL tools, with links to source records.
- **Replenishment agent:** proposes draft POs from demand + reorder points; humans approve.
- **Anomaly briefing:** unusual adjustments, margin leaks, near-expiry stock with suggested actions.
- **MCP server:** expose ERP tools to external AI assistants under the user's own permissions.

Rule: _AI proposes, deterministic code validates, a human approves, everything is audited._

## Phase 7 · Scale & operations

POS screen for company stores, delivery routes for distributors, background jobs (queues) for imports,
read replicas for reports, observability (Sentry, OpenTelemetry), multi-company/multi-currency.
