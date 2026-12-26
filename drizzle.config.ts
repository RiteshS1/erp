import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

/**
 * drizzle-kit configuration.
 *
 * `db:generate` diffs the TypeScript schema against the last snapshot and writes a SQL
 * migration to ./drizzle; `db:migrate` applies pending migrations. The same files run in
 * development, CI and production. `casing` must match the runtime client in src/db/index.ts.
 */
config({ path: process.env.DOTENV_CONFIG_PATH ?? ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true,
});
