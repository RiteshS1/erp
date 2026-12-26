# 4. CI/CD

## The short answer

> **CI**, continuous integration, checks every change automatically before it is merged: style, types and three
> levels of tests. **CD**, continuous deployment, releases the change automatically once it is merged and the
> checks pass. I use GitHub Actions. Each pull request starts three parallel jobs on clean machines, and only a
> commit that passed on `main` can be deployed.

**Continuous delivery** means every change is _ready_ to release and a person presses the button.
**Continuous deployment** means there is no button.

## From a keystroke to production

```
git commit      pre-commit hook: lint and format the changed files only
     |
git push        opens or updates a pull request
     |
CI (ci.yml)     quality           lint, format, types, unit tests
                integration       services against a real Postgres
                e2e               a real browser against a real build
     |            these three run at the same time
review, merge   a merge commit on main, and CI runs again there
     |
CD (deploy.yml) only if CI passed on main
                migrate database, build, deploy
```

Why run CI again on `main`? Two pull requests can each pass alone and fail together.

## The vocabulary

| Word         | Meaning                                                       | In `ci.yml`                            |
| ------------ | ------------------------------------------------------------- | -------------------------------------- |
| **Workflow** | One YAML file in `.github/workflows`                          | `CI`                                   |
| **Event**    | What starts it                                                | `pull_request`, `push` to `main`       |
| **Job**      | A group of steps on one machine. Jobs run in parallel.        | `quality`, `integration`, `e2e`        |
| **Runner**   | The machine. New for every job, thrown away afterwards.       | `ubuntu-latest`                        |
| **Step**     | One command (`run`) or one reusable action (`uses`), in order | `pnpm lint`, `actions/checkout`        |
| **Service**  | A container beside the job                                    | `postgres:18-alpine`                   |
| **Artifact** | A file kept after the run                                     | the Playwright report                  |
| **Cache**    | Files reused between runs, to save time                       | pnpm packages, browsers, Next.js build |
| **Secret**   | An encrypted value, hidden in logs                            | `VERCEL_TOKEN` in `deploy.yml`         |

Because each runner is new, every job begins with `checkout` and `pnpm install`. Jobs share nothing unless you
pass it on.

## Five decisions, and what goes wrong without them

| In the file                               | Without it                                                   |
| ----------------------------------------- | ------------------------------------------------------------ |
| `pnpm install --frozen-lockfile`          | CI could install newer packages than you tested              |
| `permissions: contents: read`             | A compromised action could write to the repository           |
| `concurrency` with `cancel-in-progress`   | Three quick pushes run three times, two of them pointless    |
| `timeout-minutes`                         | A stuck job can run for hours                                |
| Deploy checks out `workflow_run.head_sha` | You could deploy a newer commit than the one that was tested |

In the deploy workflow `cancel-in-progress` is **false**. Stopping a test run is harmless. Stopping halfway
through a database migration is not.

## The three levels of tests

| Level       | Tests here                             | Speed          | Catches                                             |
| ----------- | -------------------------------------- | -------------- | --------------------------------------------------- |
| Unit        | Tax, batch picking, state rules        | milliseconds   | Wrong logic                                         |
| Integration | Services with real Postgres            | seconds        | Wrong queries, missing constraints, race conditions |
| End to end  | A person clicking through, in Chromium | about a minute | Parts that work alone but not together              |

Many fast tests, few slow ones. The integration tests use a real database and not a mock, because the rules being
tested, locks and constraints, live in the database.

## Try it

```bash
gh run list --limit 5             # recent runs
gh run watch                      # follow the current one
gh run view <id> --log-failed     # only the failing part

# Break something on purpose, on a branch, and watch CI stop it:
git switch -c try/break-ci        # change a tax rate in src/modules/tax/gst.ts, commit, push
```

## Setting it up in a new project

1. Create `.github/workflows/ci.yml` with `on: pull_request` and one job: checkout, setup-node, install, test. Push.
   There is nothing else to install.
2. Add lint and type checks, then a database service, then end-to-end tests.
3. In the repository settings, protect `main` so a pull request cannot merge while a check is failing. Without
   this rule, CI is only advice. (On a private repository this needs a paid plan. It is not switched on here.)
4. Add deployment last, with credentials stored as secrets.

## Questions

**What is the benefit of CI/CD?**
Problems are found minutes after they are written, while the change is small and fresh. Releases become frequent
and dull instead of rare and frightening.

**A test passes locally and fails in CI. What do you check?**
Differences in the environment: versions, time zone, missing environment variables, leftover local data, timing on
a slower machine. For browser tests I download the report artifact and open the trace, which replays the failure.

**What is a flaky test?**
One that sometimes fails with no change in the code. A real one from this project: a browser test pressed ⌘K before
the page's JavaScript was ready. The fix was to wait for the result, not to add a sleep. Flaky tests teach people
to ignore red builds.

**How are secrets handled?**
Stored encrypted in GitHub, given only to the step that needs them, masked in logs, never in git. Pull requests
from forks do not receive them. The passwords in `ci.yml` belong to a database that lives for two minutes.

**Why does deployment use `workflow_run`?**
It starts when the CI workflow finishes, and the job checks that the result was `success`. A separate file means
the production secrets are not used by the workflow that runs pull request code.

**How do you deploy a database change safely?**
Migrate first, then release code, with changes the old code can live with. See expand and contract in
[guide 3](03-orm-and-drizzle.md).

**The new release is broken. What now?**
Put the previous build back first, which takes seconds on Vercel, and look for the cause afterwards. It works only
if the database change was backward compatible.

**Blue-green, canary, rolling?**
Blue-green: two full environments, switch traffic at once. Canary: send a small share of users to the new version
first. Rolling: replace servers a few at a time.

**Why GitHub Actions and not Jenkins?**
It sits beside the code and there is no server to maintain. Jenkins makes sense when builds must run inside a
company's own network or there is already a large investment in it.

**How would you make this pipeline faster?**
Measure first. The end-to-end job is the slowest. Options: split its tests over several runners (sharding), each
with its own database, or run only a small set on pull requests and everything on `main`.

**Why a pre-commit hook if CI checks anyway?**
It answers in seconds. It can be skipped with `--no-verify`, though, so CI is the check that counts.
