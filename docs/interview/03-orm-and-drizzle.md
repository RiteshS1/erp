# 3. ORM and Drizzle

## The short answer

> An ORM, object-relational mapper, lets me work with database tables from my programming language instead of
> writing SQL as text. I use Drizzle. I describe tables once in TypeScript, and from that I get typed queries,
> typed results and migration files. I chose it because it stays close to SQL, and an ERP needs control over
> locks and transactions.

## What it saves you from

Without an ORM, SQL is a string. The compiler cannot check it:

```ts
const rows = await client`select nmber from sales_orders where status = ${s}`;
//                               ^ typo: found when a user opens the page
```

With Drizzle the same mistake is a red line in the editor and a failed CI job:

```ts
const rows = await db
  .select({ number: salesOrders.number, customer: customers.name })
  .from(salesOrders)
  .leftJoin(customers, eq(customers.id, salesOrders.customerId))
  .where(eq(salesOrders.status, "draft"))
  .limit(25);
// rows: { number: string; customer: string | null }[]
```

Note `string | null`: a left join may find no customer, and Drizzle's types know that. This is the SQL it sends:

```sql
select "sales_orders"."number", "customers"."name" from "sales_orders"
left join "customers" on "customers"."id" = "sales_orders"."customer_id"
where "sales_orders"."status" = $1 limit $2      -- params: ['draft', 25]
```

It is one statement, with no hidden queries, and values travel as parameters. Any query can show you its SQL
with `.toSQL()`.

## Who does what

| Part          | Job                                                           | File                  |
| ------------- | ------------------------------------------------------------- | --------------------- |
| `postgres`    | The **driver**: opens connections, sends SQL, returns rows    | `src/db/index.ts`     |
| `drizzle-orm` | The **ORM**: builds SQL and types from the schema             | used in `src/modules` |
| `drizzle-kit` | A **command-line tool**: turns schema changes into migrations | `drizzle.config.ts`   |
| PostgreSQL    | Stores the data and enforces the rules                        | Docker                |

## How a schema change reaches production

Say products need a weight.

```ts
// 1. src/db/schema/master.ts
weightGrams: integer(),
```

```bash
pnpm db:generate   # 2. writes drizzle/0001_some_name.sql with ALTER TABLE ... ADD COLUMN
#                    3. READ that file. It is what will run against real data.
pnpm db:migrate    # 4. apply it to your own database
git add src/db drizzle && git commit   # 5. schema and migration in the same commit
```

6. CI applies all migrations to an empty database and runs the tests.
7. After merge, the deploy workflow migrates production **first**, then releases the new code.

Two details worth knowing:

- `generate` never contacts the database. It compares your schema with the last snapshot in `drizzle/meta`.
- `migrate` records what it has applied in the table `drizzle.__drizzle_migrations`, so each file runs once.

**Never edit a migration that others have already run.** Their database has recorded it as done and will not run
it again. Write a new one.

## Changing a live table safely: expand and contract

During a release, old and new code run at the same moment. Rename a column in one step and the old code breaks.

1. **Expand:** add the new column. Write to both.
2. **Migrate:** copy the old values across.
3. **Contract:** when nothing reads the old column, remove it in a later release.

## Try it

```bash
pnpm db:studio                    # browse the tables in a web page
docker exec -it erp-postgres psql -U erp -d erp -c 'select * from drizzle.__drizzle_migrations'
less drizzle/0000_init.sql        # the SQL that created everything
```

## Questions

**Why use an ORM at all?**
Types, no hand-written mapping from rows to objects, parameters by default, and migrations. The cost is another
layer to learn, and with heavy ORMs, SQL you did not expect.

**Why Drizzle and not Prisma?**
Prisma has its own schema language and a higher-level API, and is very pleasant for ordinary reads and writes.
Drizzle reads like SQL and has `.for("update")` in the query builder. This app depends on row locks, upserts and
aggregates, so I wanted to be near SQL. For a team new to SQL building mostly forms, I would consider Prisma.

**Why not plain SQL?**
I do use it where it is clearer. Dashboard queries use Drizzle's `sql` template, which still sends values as
parameters. The trade-off is that I state the result type myself, and the compiler trusts me.

**Do you still need to know SQL?**
Yes. The ORM writes the syntax, but choosing indexes, joins and locks, and reading query plans, is still my work.

**What is a migration?**
A versioned file that changes the database structure. Together they are the history of the schema, so any
environment can be brought to the same state.

**`push` or `migrate`?**
`drizzle-kit push` compares the schema with a live database and changes it directly, with no file. Good for
experiments. For anything shared I use `generate` and `migrate`, because the SQL is reviewed.

**How do you roll back a migration?**
Drizzle has no automatic down migration, so I write a new one that undoes the change. Dropped data does not come
back that way; that needs a backup. This is why destructive changes go last.

**How do transactions work in Drizzle?**
`db.transaction(async (tx) => { ... })`. If the function throws, everything rolls back. Our service functions
take `tx` as their first argument, so several can be combined in one transaction. Using `db` inside by mistake
would run outside the transaction, so the parameter's type is `Tx`, not `db`.

**Active Record or Data Mapper?**
In Active Record (Rails, Laravel) the object saves itself: `order.save()`. In Data Mapper (Hibernate) a separate
layer maps objects to tables. Drizzle is lighter than both: a typed query builder that returns plain objects.

**How are database errors handled?**
Postgres reports a code: `23505` for a duplicate, `23514` for a failed check. `src/lib/errors.ts` recognises these
and the services turn them into messages such as "Not enough stock on hand".

**Where is the type for a row defined?**
Nowhere by hand. `typeof salesOrders.$inferSelect` derives it from the table, so it cannot go out of date.
