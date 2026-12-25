# 5 · Data-integrity patterns every ERP needs (and what breaks without them)

Each pattern below is **implemented in this repo**. Read the file next to it.

## 1. Money as integers: `src/lib/money.ts`, `src/db/schema/_helpers.ts`

Store ₹1,234.50 as `123450` (paise) in a `bigint`. Tax rates in basis points (`1800` = 18%).

_Without it:_ `0.1 + 0.2 = 0.30000000000000004`. Summed over 10,000 invoice lines, totals don't
match the GST return, and an auditor flags it.

## 2. Stock ledger + cached balance: `inventory.ts` schema, `moveStock()`

`stock_movements` is **append-only** (like a bank statement). `stock_levels` is the running
balance, updated **in the same transaction**. Corrections are new movements, never edits.

_Without it:_ someone edits "on hand = 500" directly, and nobody can explain where 37 cartons went.
With a ledger you can always answer "why is the stock this number?"

## 3. Database constraints as the last line of defence

```sql
check (on_hand >= 0)
check (reserved >= 0 and reserved <= on_hand)
check (qty_received <= qty_ordered)
unique (channel_id, external_ref)
```

_Without them:_ any single bug in any code path (a new endpoint, a script, a hotfix) can corrupt
data. With them, Postgres rejects the write no matter which code sent it.

**Lesson found while building this repo:** with `INSERT … ON CONFLICT DO UPDATE`, Postgres evaluates
CHECK constraints against the _proposed new row_ before detecting the conflict. An outbound
movement (`on_hand = -2`) therefore always failed. Outbound stock uses a plain `UPDATE` instead.
See the comment in `moveStock()`.

## 4. Concurrency: atomic updates and row locks (`lockAvailableBatches`, `reserveFefo`)

- `SET on_hand = on_hand + $qty` is atomic. _Don't_ read the value into JS, add, and write it back:
  two requests both read 10 and both write 9 (a **lost update**).
- `SELECT … FOR UPDATE` locks the stock rows being allocated, so a concurrent allocator **waits**,
  then sees the updated reserved quantity.
- Always lock in a **consistent order** (by id, by product) to avoid **deadlocks**.

Proven by `tests/integration/inventory.test.ts › never sells the last unit twice`: 5 parallel orders each
want 40% of stock, and exactly 2 succeed.

## 5. Idempotency: `src/modules/sales/ingest.ts`

Webhooks are delivered _at least once_. Amazon will retry if your response is slow.
A unique `(channel_id, external_ref)` plus "on duplicate, return the existing order" makes the
endpoint safe to call N times. It works even when 4 retries land in the same millisecond (tested).

_Without it:_ duplicate orders, double shipments, angry customers.

## 6. State machines: `src/modules/sales/state.ts`

One table lists every legal transition. The service refuses illegal ones, and the UI derives its buttons from the same table.

_Without it:_ `status` becomes a free-text field, and you get "delivered" orders that were never shipped.

## 7. Transactions around whole business operations

`confirmSalesOrder` reserves stock for **all** lines, or for none if any line is short (tested:
"confirming fails atomically"). The service functions take a `tx` and never open their own,
so callers can compose several operations into one atomic unit.

## 8. Gap-free document numbering: `src/modules/core/numbering.ts`

GST requires sequential invoice numbers. Postgres `SEQUENCE`s skip numbers on rollback, so
we use a counter row incremented inside the business transaction (it rolls back together with it).

## 9. Price snapshots

Order lines copy `unit_price` and `gst_rate_bps` at order time. Changing a product's price
must never change historical orders or invoices.

## 10. Audit log: `src/modules/core/audit.ts`

Every state change writes _who, what, when_. The order detail page's "History" is just a query on it.

## 11. Separation of duties: `src/lib/rbac.ts`

The purchasing role can create POs but not approve them, and finance approves. This is a basic internal-control requirement for auditors.

## 12. Validate at every boundary

zod validates forms (server actions) and webhook payloads. The client-side order total is only
an _estimate_; the server recalculates everything, because nothing from the browser can be trusted.
