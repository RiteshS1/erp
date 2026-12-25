# 0004 · Money as integer minor units

**Status:** accepted

**Context.** Floating-point arithmetic cannot represent most decimal amounts exactly; GST invoices must reconcile to the paisa.

**Decision.** All amounts are `bigint` paise in the DB and `number` integers in TypeScript (safe up to
₹90 trillion). Rates are integer basis points. Rounding is half-away-from-zero, applied per line. Parsing
user input converts strings to paise without going through floats.

**Consequences.**

- Totals always reconcile; tests can assert exact values.
  − Every display needs `formatINR()`, and every input needs `parseRupeesToMinor()`.
