import { createHmac } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { requestLimits } from "@/db/schema";
import { env } from "@/lib/env";

/**
 * Fixed-window limits for public actions. Counters live in the database because serverless
 * instances share no memory. Subjects are stored as a keyed hash, so the table holds no
 * addresses or emails.
 */
export type Limit = { name: string; max: number; windowMinutes: number };

export const LOGIN_LIMIT: Limit = { name: "login", max: 8, windowMinutes: 15 };
export const CREATE_COMPANY_LIMIT: Limit = { name: "create-company", max: 10, windowMinutes: 60 };

const keyOf = (limit: Limit, subject: string) =>
  `${limit.name}:${createHmac("sha256", env.BETTER_AUTH_SECRET).update(subject).digest("base64url")}`;

/** Address of the client. On Vercel the platform sets this header; clients cannot forge it. */
export const clientAddress = (headers: Headers) =>
  headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** Count an attempt and report whether it is still within the limit. */
export async function withinLimit(limit: Limit, subject: string): Promise<boolean> {
  const expiresAt = sql`now() + make_interval(mins => ${limit.windowMinutes}::int)`;
  const expired = sql`${requestLimits.expiresAt} <= now()`;
  const [row] = await db
    .insert(requestLimits)
    .values({ key: keyOf(limit, subject), count: 1, expiresAt })
    .onConflictDoUpdate({
      target: requestLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${requestLimits.count} + 1 end`,
        expiresAt: sql`case when ${expired} then ${expiresAt} else ${requestLimits.expiresAt} end`,
      },
    })
    .returning({ count: requestLimits.count });
  /* The first attempt in a window also removes counters that have expired. */
  if (row.count === 1) await db.delete(requestLimits).where(lt(requestLimits.expiresAt, sql`now()`));
  return row.count <= limit.max;
}

export async function clearLimit(limit: Limit, subject: string) {
  await db.delete(requestLimits).where(eq(requestLimits.key, keyOf(limit, subject)));
}
