import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Database client.
 *
 * Exposes a single Drizzle instance over one connection pool per server process. The pool
 * is cached on globalThis in development because hot reloading re-evaluates modules and
 * would otherwise open a new pool on every change.
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

const client =
  globalForDb.pg ??
  postgres(env.DATABASE_URL, {
    max: env.NODE_ENV === "production" ? 10 : 5,
    /* A hosted database may suspend when idle, so unused connections are not kept. */
    idle_timeout: 20,
    connect_timeout: 15,
  });

if (env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type DB = typeof db;
/** A transaction handle exposes the same query API as `db`. */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export type DbOrTx = DB | Tx;
