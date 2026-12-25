import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

/**
 * Two test "projects" — the testing pyramid in practice:
 *  - unit:        pure business logic (tax maths, FEFO allocation, state machines). Milliseconds, no DB.
 *  - integration: services against a REAL Postgres (constraints, locks, transactions). Seconds.
 * E2E (Playwright) sits on top: whole app in a real browser. Slowest, fewest.
 */
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/modules/**"],
      reporter: ["text-summary", "html"],
    },
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["src/**/*.test.ts"], environment: "node" },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          setupFiles: ["tests/integration/setup.ts"],
          // Tests share one database, so run files one after another.
          fileParallelism: false,
          testTimeout: 20_000,
        },
      },
    ],
  },
});
