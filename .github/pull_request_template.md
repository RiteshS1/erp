## What & why

<!-- What does this change do, and what business problem does it solve? -->

## Type

- [ ] feat — new capability
- [ ] fix — bug fix
- [ ] chore / refactor / docs / test / ci

## How it was tested

- [ ] Unit tests
- [ ] Integration tests (database)
- [ ] E2E tests (Playwright)
- [ ] Manually, as role: <!-- e.g. warehouse -->

## ERP checklist

- [ ] Stock / money changes go through the service layer inside one transaction
- [ ] New server actions check permissions (`requireActionPermission`)
- [ ] Schema change has a migration, and it is backward-compatible
- [ ] State-changing actions write an audit log entry
