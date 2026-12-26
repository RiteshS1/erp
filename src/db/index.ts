import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * THE DATABASE CONNECTION. Every query in the app goes through the `db` exported here.
 *
 *   your code -> drizzle (builds SQL, knows the types) -> postgres (driver, sends it) -> PostgreSQL
 *
 * Drizzle is the ORM: `db.select().from(products)` is checked by the compiler, and values
 * are sent separately from the SQL text, which prevents SQL injection.
 * Interview guide: docs/interview/03-orm-and-drizzle.md
 *
 * One connection POOL per server process. Opening a connection is slow, so a few stay
 * open and queries borrow them.
 *
 * In dev, Next.js hot-reloads modules; without the globalThis cache every reload
 * would open a NEW pool and you'd exhaust Postgres' max_connections in minutes.
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

const client =
  globalForDb.pg ??
  postgres(env.DATABASE_URL, {
    max: env.NODE_ENV === "production" ? 10 : 5,
  });

if (env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type DB = typeof db;
/** A transaction handle has the same query API as `db`. */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export type DbOrTx = DB | Tx;
