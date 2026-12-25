import { config } from "dotenv";
import { beforeAll } from "vitest";

// Integration tests ALWAYS hit the throwaway test database, never your dev data.
// In CI the workflow sets DATABASE_URL explicitly; locally we read .env.test.
config({ path: ".env.test", override: !process.env.CI, quiet: true });
if (!process.env.DATABASE_URL?.includes("test")) {
  throw new Error(`Integration tests must run against a test database, got ${process.env.DATABASE_URL}`);
}

beforeAll(async () => {
  const { seed } = await import("@/db/seed");
  await seed({ history: false }); // every test file starts from the same known state
});
