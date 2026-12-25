import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const isCI = !!process.env.CI;

/**
 * E2E tests drive a real browser against a real build of the app on port 3100,
 * backed by the erp_test database (seeded fresh in global-setup).
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI, // a stray test.only must never silently skip the suite in CI
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure", // a full replay of failed tests, viewable in the HTML report
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // CI builds once in an earlier step; locally we build here.
    command: isCI ? `pnpm start --port ${PORT}` : `pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 180_000,
    env: {
      DATABASE_URL: "postgres://erp:erp@localhost:5433/erp_test",
      BETTER_AUTH_SECRET: "test-only-secret-test-only-secret-1234",
      BETTER_AUTH_URL: `http://localhost:${PORT}`,
    },
  },
});
