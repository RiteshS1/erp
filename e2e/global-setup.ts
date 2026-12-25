import { execSync } from "node:child_process";

/**
 * Runs once before all E2E tests: bring the test DB schema up to date and load
 * a fresh, known dataset. Deterministic data = deterministic tests.
 */
export default function globalSetup() {
  const env = {
    ...process.env,
    DATABASE_URL: process.env.E2E_DATABASE_URL ?? "postgres://erp:erp@localhost:5433/erp_test",
    BETTER_AUTH_SECRET: "test-only-secret-test-only-secret-1234",
  };
  execSync("pnpm drizzle-kit migrate", {
    stdio: "inherit",
    env: { ...env, DOTENV_CONFIG_PATH: ".env.test" },
  });
  execSync("pnpm tsx src/db/seed.ts", { stdio: "inherit", env });
}
