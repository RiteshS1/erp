import { config } from "dotenv";
import { beforeAll } from "vitest";

/*
 * Integration tests always use the test database. CI provides DATABASE_URL;
 * locally it is read from .env.test.
 */
config({ path: ".env.test", override: !process.env.CI, quiet: true });
if (!process.env.DATABASE_URL?.includes("test")) {
  throw new Error(`Integration tests must run against a test database, got ${process.env.DATABASE_URL}`);
}

beforeAll(async () => {
  const { seed } = await import("@/db/seed");
  await seed({ history: false });
});
