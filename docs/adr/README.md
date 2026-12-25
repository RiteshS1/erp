# Architecture Decision Records

An ADR is a short note recording **one significant decision**: its context, the decision, and its consequences.
Six months from now, "why on earth is it built like this?" has a written answer.
Format: Context → Decision → Consequences. ADRs are never edited after acceptance: a new ADR supersedes an old one.

| #                                | Decision                                                     |
| -------------------------------- | ------------------------------------------------------------ |
| [0001](0001-modular-monolith.md) | Modular monolith on Next.js, not microservices               |
| [0002](0002-postgres-drizzle.md) | PostgreSQL + Drizzle, with the database enforcing invariants |
| [0003](0003-stock-ledger.md)     | Inventory as an append-only ledger with cached balances      |
| [0004](0004-integer-money.md)    | Money as integer minor units, rates as basis points          |
