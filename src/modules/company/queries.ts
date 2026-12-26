import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { companies, user } from "@/db/schema";

/** Remembers the demo company created in this browser, so it can be reopened after signing out. */
export const WORKSPACE_COOKIE = "workspace";

export async function getRememberedCompany() {
  const slug = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  if (!slug) return null;
  const [company] = await db
    .select()
    .from(companies)
    .where(and(eq(companies.slug, slug), eq(companies.isDemo, true)));
  return company ?? null;
}

export async function listMembers(companyId: string) {
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive })
    .from(user)
    .where(eq(user.companyId, companyId))
    .orderBy(asc(user.role));
}
