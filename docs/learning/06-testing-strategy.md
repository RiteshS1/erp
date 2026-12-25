# 6 · Testing strategy

```
          ▲  fewer, slower, most realistic
         ╱ ╲      E2E (Playwright)          e2e/*.spec.ts            ~10 s
        ╱───╲     whole app in a real browser, real DB
       ╱     ╲    Integration (Vitest)      tests/integration/*      ~1 s
      ╱───────╲   services against real Postgres: constraints, locks, transactions
     ╱         ╲  Unit (Vitest)             src/**/*.test.ts         ~200 ms
    ╱───────────╲ pure functions: GST, FEFO, state machine, RBAC, money
          many, fast, precise
```

| Layer       | Answers                                                      | Example                                              |
| ----------- | ------------------------------------------------------------ | ---------------------------------------------------- |
| Unit        | "Is this rule correct for every edge case?"                  | CGST+SGST split on odd paise; FEFO skips near-expiry |
| Integration | "Does it work with the real database under real conditions?" | 5 concurrent reservations, so no overselling         |
| E2E         | "Can a user do their job end to end?"                        | sales confirms → warehouse ships; webhook 201/200    |

**Why not mock the database?** ERP correctness _lives_ in the database: constraints, locks,
transactions. A mocked DB would have hidden the `ON CONFLICT` + CHECK bug this repo hit.

**Deterministic data.** Integration files and the E2E run reseed the test DB first, so tests
never depend on leftovers from previous runs.

## Commands

```bash
pnpm test               # unit
pnpm test:integration   # needs `pnpm db:up`
pnpm test:e2e           # builds the app, seeds erp_test, runs Chromium
pnpm exec playwright show-report   # open the last HTML report (traces, screenshots)
```

## Bugs these tests caught while building

1. `ON CONFLICT` + CHECK constraint made every outbound stock movement fail (integration).
2. Webhook response returned the order's pre-confirmation status (E2E).
3. Typecheck passed locally but failed on a clean machine (CI).
