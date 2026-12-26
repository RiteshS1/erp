import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

/** Health check for load balancers and uptime monitors. Verifies database connectivity. */
export async function GET() {
  await connection();
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok", db: "up" });
  } catch {
    return Response.json({ status: "error", db: "down" }, { status: 503 });
  }
}
