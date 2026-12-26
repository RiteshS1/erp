# 5. One click, end to end

"Tell me what happens when a user clicks a button" is a favourite question, because the answer touches everything.
Here is a sales user pressing **Confirm & reserve stock**.

| #   | What happens                                                                                           | Where                                      |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 1   | The button calls what looks like a normal function. Next.js turns it into an HTTP POST.                | `sales/orders/[id]/order-actions.tsx`      |
| 2   | The proxy checks that a session cookie exists. Cheap, no database. Not a security check on its own.    | `src/proxy.ts`                             |
| 3   | The server action finds the user and checks the permission `sales:create`.                             | `src/modules/sales/actions.ts`             |
| 4   | It opens a transaction and calls the service.                                                          | same file                                  |
| 5   | The service locks the order row and asks the state machine: may a draft be confirmed?                  | `src/modules/sales/service.ts`, `state.ts` |
| 6   | For each item it locks the stock rows and picks batches, soonest expiry first.                         | `src/modules/inventory/service.ts`         |
| 7   | It increases `reserved`, stores which batches were chosen, updates the status, writes the audit entry. | same transaction                           |
| 8   | Commit. If anything failed on the way, Postgres undoes all of it.                                      | PostgreSQL                                 |
| 9   | `revalidatePath` marks the page as out of date, and the new page returns in the same response.         | `actions.ts`                               |
| 10  | The stage tracker moves to "Confirmed". The warehouse now sees one more order to pack.                 | `stage-track.tsx`, dashboard               |

If stock is short, step 6 throws a `DomainError`. The transaction rolls back and the user reads which product is
short. An unexpected error is logged, and the user sees a general message with no internals.

**Why check permission in step 3 if the button is hidden from other roles?**
A server action is a public endpoint. Anyone signed in can send that request without the button. Hiding it is
convenience; the check is security.

## How the tools depend on each other

```
src/db/schema/*.ts  --drizzle-kit-->  drizzle/*.sql  --migrate-->  Postgres in Docker   (your machine)
        |                                             --migrate-->  Postgres service     (CI)
        | types                                       --migrate-->  managed Postgres     (production)
        v
  services -> server actions -> pages
```

One schema file feeds the types in the code and the structure of every database. Change it, and TypeScript shows
each place that must follow, the migration carries the change to each environment, and CI proves that they agree.

## Presenting the project

**In 30 seconds**

> I built an ERP for a consumer goods company with five warehouses and six sales channels. It covers buying, stock
> and selling, with expiry dates and Indian GST. The interesting part is correctness: two people can never sell the
> same carton, and every stock figure can be explained from a ledger. It is TypeScript, Next.js and Postgres, tested
> at three levels, with GitHub Actions checking every change.

**"What was the hardest bug?"**

> Stock leaving a warehouse always failed. I used one upsert for both directions, `insert ... on conflict do update`.
> Postgres checks constraints on the row you _propose to insert_ before it notices the conflict. For stock going out
> that row had a negative quantity, so it broke `on_hand >= 0`, even though the final value would have been fine. I
> split it: upsert for stock in, plain update for stock out. The reason is in a comment in `moveStock`.

**"How is an ERP different from another web app?"**

> In most apps a record belongs to one user. Here one order passes through sales, warehouse and finance, and each
> changes numbers the others depend on. So the hard parts are workflow, permissions, simultaneous changes and
> history, not the screens.

**"What would you do next?"**

> Enforce credit limits, then invoices and returns. Before real use: error monitoring, tested backups, and moving
> webhook processing to a queue so that a burst from a marketplace cannot slow the app.

## Architecture questions

**Why one application and not microservices?**
Confirming an order touches sales and inventory in one transaction. In separate services with separate databases that
guarantee is gone, and you need sagas and compensation. Microservices mainly solve a problem of many teams. The
modules here have clear borders, so one could be separated later.

**Server Component or Client Component?**
A Server Component runs on the server, can query the database, and sends no JavaScript. A Client Component
(`"use client"`) handles state and clicks. Pages here are server components; forms, tooltips and the chart are client
components.

**Server action or API route?**
Actions are for our own interface. API routes are for other systems, such as `/api/channels/AMZ/orders`, which need a
stable URL, status codes and an API key.

**What is idempotency?**
Doing something twice has the same effect as doing it once. A marketplace sends an order again if our reply is slow.
A unique key on channel and order number means the second call returns the existing order: 201 the first time, 200
after that.

**Authentication or authorisation?**
Who you are, and what you may do. Better Auth handles the first, with sessions stored in Postgres. `src/lib/rbac.ts`
handles the second. Code asks for a permission and not a role name, so a new role needs one change.

**Session cookie or JWT?**
Sessions are rows in the database, so deleting the row ends access. A JWT is valid until it expires, wherever it is.
For a company system, being able to cut off a leaver matters more than saving one query.

**What is separation of duties?**
The person who raises a purchase order cannot approve it if it is ₹1,00,000 or more. It prevents fraud, and it is
checked in the service, not only in the interface.
