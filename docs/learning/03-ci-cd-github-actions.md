# 3 · CI/CD with GitHub Actions: concepts, YAML, and our real pipeline

## Vocabulary

| Term                                    | Meaning                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **CI** (Continuous Integration)         | Every push/PR is automatically built and tested, so broken code is caught _before_ it merges              |
| **CD** (Continuous Delivery/Deployment) | Code that passes CI is automatically released (Deployment) or is one click from release (Delivery)        |
| **Workflow**                            | A YAML file in `.github/workflows/`. Ours: `ci.yml`, `deploy.yml`                                         |
| **Trigger (`on:`)**                     | The event that starts a workflow: `push`, `pull_request`, `workflow_run`, `schedule`, `workflow_dispatch` |
| **Job**                                 | A group of steps that runs on one fresh VM (a _runner_). Jobs run **in parallel** unless you add `needs:` |
| **Step**                                | One command (`run:`) or a reusable action (`uses:`)                                                       |
| **Action**                              | A packaged, versioned step, e.g. `actions/checkout@v7`                                                    |
| **Service container**                   | A Docker container (our Postgres) started next to a job for its duration                                  |
| **Artifact**                            | A file a job uploads for you to download (our Playwright HTML report)                                     |
| **Cache**                               | Files reused between runs (pnpm store, Playwright browsers, `.next/cache`)                                |
| **Secret**                              | Encrypted value (API tokens, prod DB URL) injected as env vars, masked in logs                            |
| **Environment**                         | Named deploy target (`production`) with its own secrets and optional manual approval                      |

## Our pipeline end to end

```
 developer                GitHub                                   Vercel / DB
 ─────────                ──────                                   ───────────
 git push branch ──▶ PR opened ──▶ CI workflow
                                   ├─ quality      (lint, format, types, unit)   ~1 min
                                   ├─ integration  (Postgres service)            ~1 min
                                   └─ e2e          (build + Playwright)          ~2 min
                     all green + review ──▶ merge to main
                                   └─▶ CI runs again on main
                                         └─ success ──▶ Deploy workflow
                                                         ├─ migrate prod DB ──────▶ Postgres
                                                         └─ vercel build/deploy ──▶ live
```

## `ci.yml` explained

```yaml
on:
  pull_request: # every PR, any target branch
  push:
    branches: [main] # and every commit that lands on main
  workflow_dispatch: # manual "Run workflow" button
```

```yaml
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

`${{ }}` is an **expression**. On PRs, a new push cancels the outdated run (saves minutes). On
`main` we never cancel, because every commit there should have a verdict.

```yaml
permissions:
  contents: read
```

**Least privilege.** The automatic `GITHUB_TOKEN` can only read code. If a compromised
dependency runs in CI, it can't push to your repo.

```yaml
env:
  DATABASE_URL: postgres://erp:erp@localhost:5433/erp_test
```

Workflow-level env vars are visible to every job. These are throwaway credentials for a
container that exists only for the job, so they don't need to be secrets.

```yaml
services:
  postgres:
    image: postgres:18-alpine
    ports: ["5433:5432"]
    options: --health-cmd "pg_isready -U erp" ...
```

GitHub starts Postgres **and waits until the health check passes** before running steps.
Port 5433 on the runner maps to 5432 in the container, matching local dev exactly.

```yaml
- uses: pnpm/action-setup@v6 # installs pnpm (version from package.json)
- uses: actions/setup-node@v7
  with: { node-version: 26, cache: pnpm } # restores the pnpm store cache
- run: pnpm install --frozen-lockfile # FAIL if pnpm-lock.yaml is stale
```

`--frozen-lockfile` guarantees CI installs **exactly** what you tested locally.

```yaml
- uses: actions/cache@v6
  with:
    path: ~/.cache/ms-playwright
    key: playwright-${{ runner.os }}-${{ steps.pw.outputs.version }}
```

A cache is keyed by a string. Same key means restore; new Playwright version means a new key and a fresh download.
`steps.pw.outputs.version` reads a value an earlier step wrote to `$GITHUB_OUTPUT`.

```yaml
- name: Upload Playwright report
  if: ${{ !cancelled() }} # run even if tests FAILED (that's when you need it)
  uses: actions/upload-artifact@v7
```

## A real failure from this repo, and the lesson

Our very first CI run failed on `typecheck` while integration and E2E passed:

```
error TS2304: Cannot find name 'LayoutProps'.
```

`LayoutProps` is generated by Next.js into `.next/types`. Locally it existed because we had run
`next build`. On a **fresh CI machine** it didn't. Fix (commit `fix(ci): …`):
`"typecheck": "next typegen && tsc --noEmit"`.

**Lesson:** CI starts from a clean checkout every time. Anything your build relies on must
be produced by a command in the repo, never by "something I ran once on my laptop".

## `deploy.yml` (CD) key ideas

- `on: workflow_run: workflows: [CI], types: [completed]` with `if: conclusion == 'success'`:
  deploy **only** after CI is green.
- `ref: ${{ github.event.workflow_run.head_sha }}`: deploy the **exact commit CI tested**.
- `concurrency: deploy-production, cancel-in-progress: false`: deploys queue up and are never
  cancelled halfway through a migration.
- `environment: production`: add required reviewers in _Settings → Environments_ to get a
  manual approval gate before production.
- **Migrate first, then deploy.** Migrations must be backward-compatible (see 04-deployment.md).

## Git workflow used in this repo

1. `main` is always deployable.
2. Work happens on short-lived branches: `feat/sales-orders`, `fix/...`, `docs/...`, `chore/...`.
3. **Conventional Commits**, one task per commit:
   `feat(sales): …`, `fix(ci): …`, `chore(db): …`, `test(e2e): …`, `docs: …`, `style: …`, `ci: …`
   These make the history readable, and tools can generate changelogs and version bumps from them.
4. Open a PR → CI must pass → review → merge (merge commit/rebase keeps the task commits).

### Do this next in GitHub settings (5 minutes, very educational)

_Settings → Branches → Add branch ruleset for `main`_:

- ✅ Require a pull request before merging
- ✅ Require status checks to pass: `Lint · Format · Types · Unit tests`, `Integration tests (Postgres)`, `E2E tests (Playwright)`
- ✅ Block force pushes

After that, nobody (including you) can push broken code straight to `main`.

## Shift left: catch problems even earlier

| Where           | Speed    | What we use                                        |
| --------------- | -------- | -------------------------------------------------- |
| Editor          | instant  | TypeScript, ESLint, Prettier extensions            |
| Pre-commit hook | seconds  | `lint-staged`: format + lint only the staged files |
| CI on PR        | minutes  | full suite                                         |
| Production      | too late | monitoring, error tracking                         |

The earlier a bug is caught, the cheaper it is to fix.
