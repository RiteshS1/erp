# 0003 · Inventory as an append-only ledger with cached balances

**Status:** accepted

**Context.** Stock must be explainable ("why do we have 412?"), auditable, and fast to query across
thousands of SKUs and many warehouses.

**Decision.** `stock_movements` is append-only (signed quantities, reference to the source document).
`stock_levels` holds the current balance per (product, warehouse, batch), updated in the same
transaction through one function, `moveStock()`. Reservations are a separate `reserved` column,
because they earmark stock without moving it.

**Consequences.**

- Any balance can be rebuilt and verified from the ledger (an integration test does this).
- Reads of current stock are O(rows per product), not O(history).
  − Two places to keep in sync, so all writes MUST go through `moveStock()`.
