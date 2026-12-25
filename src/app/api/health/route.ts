import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

/**
 * Health check used by load balancers, uptime monitors and our Playwright
 * webServer config. It touches the database, so "healthy" means "can serve".
 */
export async function GET() {
  await connection(); // always run at request time, never prerender
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok", db: "up" });
  } catch {
    return Response.json({ status: "error", db: "down" }, { status: 503 });
  }
}
