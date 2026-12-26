# Interview guides

Five short guides, one per topic, all about code in this repository. The outputs shown are real.

| Guide                                                  | You will be able to explain                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| [1. Docker](01-docker.md)                              | Images, containers, volumes, ports, and what Docker does here            |
| [2. PostgreSQL and SQL](02-postgres-and-sql.md)        | Transactions, locks, constraints, indexes, reading a query plan          |
| [3. ORM and Drizzle](03-orm-and-drizzle.md)            | What an ORM is, why this one, and how a schema change reaches production |
| [4. CI/CD](04-ci-cd.md)                                | What happens between `git push` and a live site                          |
| [5. One click, end to end](05-one-click-end-to-end.md) | How all the parts work together, and how to present the project          |

## How to use them

1. Read "The short answer" and say it aloud in your own words.
2. Run "Try it". Interviewers can tell who has done it and who has read about it.
3. Cover the answers and go through the questions.
4. Learn the follow-up as well. "Why not X?" is where most interviews are decided.

## A shape that works for any "why did you choose X?"

> We needed **[requirement]**. We chose **[X]** because **[reason tied to that requirement]**.
> The cost is **[a real drawback]**. I would choose **[Y]** instead if **[condition]**.

Example: _"We needed to guarantee the same carton is never sold twice, so we chose Postgres for its
transactions and row locks. The cost is that a single primary server limits write throughput. For millions of
sensor readings per second I would look at a different kind of store."_

Naming the drawback shows judgement. An answer with no drawback sounds memorised.

## Say what is not built

This is a portfolio project, and it is stronger to say so than to be caught out:

- The deploy workflow is written but switched off until hosting secrets are added.
- Credit limits are stored and shown, but not yet enforced when an order is confirmed.
- Invoicing, returns and accounting are on the [roadmap](../roadmap.md).
- There is one migration so far, so expand and contract is understood here, not yet practised.
- It has never carried real traffic. Performance statements are about query plans on demo data.
