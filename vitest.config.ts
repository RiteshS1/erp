import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

/**
 * Two projects:
 *  - unit: pure business logic (tax, FEFO allocation, state machines). No I/O.
 *  - integration: services against PostgreSQL, covering constraints, locks and transactions.
 *    Files share one database and therefore run sequentially.
 */
export default defineConfig({
  plugins: [tsconfigPaths()],
  /* Next.js replaces this guard at build time; the tests run on the server. */
  resolve: {
    alias: { "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)) },
  },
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
          fileParallelism: false,
          testTimeout: 20_000,
        },
      },
    ],
  },
});
