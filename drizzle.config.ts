import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

/**
 * SETTINGS FOR drizzle-kit, the command-line tool that manages the database structure.
 *
 *   src/db/schema/*.ts  --pnpm db:generate-->  drizzle/0001_name.sql  --pnpm db:migrate-->  database
 *
 * generate  compares the TypeScript schema with the last snapshot and writes the SQL. Read it before committing.
 * migrate   runs the files this database has not run yet. It remembers them in drizzle.__drizzle_migrations.
 *
 * The same files run on your machine, in CI and in production, so all three have the same structure.
 * This tool never runs inside the app. Interview guide: docs/interview/03-orm-and-drizzle.md
 */
config({ path: process.env.DOTENV_CONFIG_PATH ?? ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  casing: "snake_case", // reorderPoint in TypeScript, reorder_point in SQL. Must match src/db/index.ts.
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true, // ask before running statements when using `drizzle-kit push`
});
