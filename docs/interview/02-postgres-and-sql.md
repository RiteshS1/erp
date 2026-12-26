# 2. PostgreSQL and SQL

## The short answer

> PostgreSQL is a relational database: data lives in tables with defined types, and rules between tables are
> enforced by the database itself. I chose it because an ERP must never be half right. Confirming an order
> changes several tables, and either all of those changes happen or none do. Postgres gives me transactions, row
> locks and constraints for that.

## The idea to remember: the database is the last line of defence

Application code has bugs, and there is more than one way in: the website, the Amazon webhook, a script. A rule
inside the database holds for all of them.

```sql
-- stock can never go below zero, whoever asks
check (on_hand >= 0)
check (reserved >= 0 and reserved <= on_hand)
-- the same Amazon order cannot be imported twice
unique (channel_id, external_ref)
```

Try to break it and Postgres refuses:

```
ERROR:  new row for relation "stock_levels" violates check constraint "stock_on_hand_non_negative"
```

## Transactions and ACID, using one order

Confirming an order with three items must reserve three products, record the batches, change the status and
write an audit entry.

| Letter          | Meaning                                             | In this example                                              |
| --------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| **A**tomicity   | All or nothing                                      | Item 3 is out of stock, so items 1 and 2 are released too    |
| **C**onsistency | Rules hold after every transaction                  | `reserved <= on_hand` is always true                         |
| **I**solation   | Simultaneous transactions do not corrupt each other | Two people confirming at once cannot reserve the same carton |
| **D**urability  | Once committed, it survives a crash                 | Written to the write-ahead log before "OK" is returned       |

Atomicity is tested in `tests/integration/sales.test.ts`: _"confirming fails atomically when any line is short"_.

## Two people, one last carton

The most useful story in this project. Ten units are left, and two orders for ten arrive together.

**The bug:** both read "10 available", both reserve 10. You have promised 20. This is a **race condition**.

**The fix:** lock the rows before reading them.

```sql
select id, on_hand, reserved from stock_levels
where product_id = $1 and warehouse_id = $2
order by id
for update;   -- the second transaction waits here
```

The second order waits until the first commits, reads the _new_ figure, and is refused properly. See
`lockAvailableBatches` in `src/modules/inventory/service.ts`, and the test _"never sells the last unit twice"_.

`order by id` prevents a **deadlock**. If one transaction locks A then B while another locks B then A, each waits
for the other forever. When everyone locks in the same order, that cannot happen.

### See a lock with your own eyes

Open two terminals, each with `docker exec -it erp-postgres psql -U erp -d erp`.

```sql
-- terminal 1
begin;
select code from warehouses where code = 'BHW-DC' for update;

-- terminal 2: this hangs until terminal 1 runs commit;
select code from warehouses where code = 'BHW-DC' for update;
```

Add `nowait` in terminal 2 and it fails at once: `could not obtain lock on row in relation "warehouses"`.

## Indexes

An index is a sorted copy of some columns with pointers to the rows, like the index of a book. Without one,
Postgres reads the whole table. The cost: every insert must also update each index, so you add them for queries
you really run.

In a **multi-column index the order matters**. `(status, order_date)` helps "drafts, newest first" and "all
drafts". It does little for a search on `order_date` alone, just as a phone book sorted by surname does not help
you find everyone called Priya.

### Reading a query plan

```sql
explain analyze select * from sales_orders where status = 'draft';
```

```
Bitmap Heap Scan on sales_orders (actual time=0.009..0.010 rows=2.00 loops=1)
  ->  Bitmap Index Scan on sales_orders_status_order_date_index
        Index Cond: (status = 'draft'::sales_order_status)
Execution Time: 0.035 ms
```

Read from the inside out: it used the index to find 2 rows, then fetched those rows. `Seq Scan` on a **large**
table with few rows returned is the usual sign of a missing index. On a small table it is correct, because
reading everything is cheaper.

## SQL worth being able to write

**Join, group and filter groups.** `where` filters rows before grouping; `having` filters groups after.

```sql
select p.sku, w.code, sum(sl.on_hand - sl.reserved) as available
from stock_levels sl
join products p   on p.id = sl.product_id
join warehouses w on w.id = sl.warehouse_id
group by p.sku, w.code, p.reorder_point
having sum(sl.on_hand - sl.reserved) < p.reorder_point;
```

**Include days with no sales.** Start from a list of dates and `left join` the orders. Grouping the orders alone
would silently skip empty days. This is `getDailySales` in the dashboard.

```sql
select d::date, coalesce(sum(o.grand_total), 0)
from generate_series(current_date - 29, current_date, interval '1 day') d
left join sales_orders o on o.order_date = d::date and o.status <> 'cancelled'
group by d order by d;
```

The status condition is in the `on` clause on purpose. In `where` it would remove the empty days again.

**Window function: a calculation across rows without collapsing them.** Here, a 7-row moving average.

```sql
select order_date, sum(grand_total) as sales,
       avg(sum(grand_total)) over (order by order_date rows 6 preceding) as moving_avg
from sales_orders where status <> 'cancelled'
group by order_date order by order_date desc;
```

**Upsert:** insert, or update if the row exists, in one atomic statement. Used for stock receipts and document numbers.

```sql
insert into document_sequences (doc_type, year, next_value) values ('sales_order', 2026, 2)
on conflict (doc_type, year) do update set next_value = document_sequences.next_value + 1
returning next_value - 1;
```

## Questions

**Why Postgres and not MongoDB?**
Orders, items, products and stock are strongly related, and the relations must be correct. MongoDB does support
transactions across documents, but there you design around avoiding them, and foreign keys are not enforced.
MongoDB suits data that is read and written as one self-contained document. Where I need flexible fields, Postgres
has `jsonb`, used here for shipping addresses and audit details.

**Why Postgres and not MySQL?**
MySQL would work. Postgres 18 gives me native `uuidv7()`, `unique nulls not distinct`, strong `jsonb` and
schema changes inside transactions. If a team already ran MySQL well, I would use MySQL.

**What isolation level do you use?**
The Postgres default, **read committed**: each statement sees what was committed before it began. That alone does
not prevent the last-carton problem, so I add `for update` on the rows that matter. `serializable` would also
work, but the app must then retry failed transactions.

**What is MVCC?**
Multi-version concurrency control. An update writes a new version of the row and keeps the old one for
transactions still reading it. So readers do not block writers. Old versions are cleaned up by `vacuum`.

**Optimistic or pessimistic locking?**
`for update` is pessimistic: lock first. Optimistic means a version column and
`update ... where version = 5`; no row updated means someone else was first, so retry. Optimistic is better when
conflicts are rare. Popular stock conflicts often, so I lock.

**Why store money as integers?**
Floating point cannot represent 0.1 exactly: `0.1 + 0.2` gives `0.30000000000000004`. We store paise as `bigint`
and divide only when displaying. `numeric` is the other correct choice.

**Why keep a ledger instead of only a stock number?**
A number cannot explain itself. `stock_movements` has one row per change and is never edited, so every balance has
a history. `stock_levels` holds the current total so that reads stay fast. Both are written in the same
transaction, and a test checks that they agree.

**What are primary and foreign keys?**
A primary key identifies a row. A foreign key must match an existing row in another table, so an order cannot
point to a customer who does not exist.

**Why UUIDs, and why version 7?**
UUIDs do not reveal how many orders you have and can be created anywhere. Version 4 is random, so inserts land all
over the index. Version 7 starts with a timestamp, so new rows go at the end.

**What is normalisation, and where do you break it?**
Storing each fact once. A deliberate exception: price and tax rate are copied onto each order line, because next
month's price change must not alter last month's order.

**What is the N+1 problem?**
One query for 25 orders, then one more per order for its customer: 26 queries. A join does it in one.

**What is SQL injection, and how do you prevent it?**
Input that is executed as SQL. We send values separately as parameters (`$1`), so they are never parsed as code.

**What is a connection pool?**
Opening a connection is slow, and each one is a process on the server (the default limit is 100). A pool keeps a
few open and lends them out. Ours is in `src/db/index.ts`. With many serverless instances you also need an
external pooler such as PgBouncer.

**A query is slow. What do you do?**
Run `explain analyze`. Look for a sequential scan on a big table, or estimated row counts far from the actual ones.
Then add or fix an index, fetch fewer rows, or run `analyze` to refresh statistics. Measure again.

**`delete`, `truncate`, `drop`?**
`delete` removes rows, can have a `where`. `truncate` empties the table quickly. `drop` removes the table itself.
