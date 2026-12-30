"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { companies, user as users } from "@/db/schema";
import { SAMPLE_COMPANY } from "@/db/seed-data";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { DomainError, ForbiddenError, toActionResult, type ActionResult } from "@/lib/errors";
import { clientAddress, CREATE_COMPANY_LIMIT, withinLimit } from "@/lib/rate-limit";
import { ROLES, type Role } from "@/lib/rbac";
import { getCurrentUser, requireActionPermission } from "@/server/session";
import { demoPassword } from "./credentials";
import { getRememberedCompany, WORKSPACE_COOKIE } from "./queries";
import {
  createCompanySchema,
  updateCompanySchema,
  type CreateCompanyInput,
  type UpdateCompanyInput,
} from "./schema";
import { createDemoCompany, updateCompany } from "./service";

/** Start a session as the member of a demo company who holds the given role. */
async function enterDemoCompany(company: typeof companies.$inferSelect, role: Role) {
  if (!company.isDemo) throw new ForbiddenError("Roles can only be switched in demo companies");
  const [member] = await db
    .select({ email: users.email })
    .from(users)
    .where(and(eq(users.companyId, company.id), eq(users.role, role)));
  if (!member) throw new DomainError("NOT_FOUND", "Nobody has this role");
  await auth.api.signInEmail({
    body: { email: member.email, password: demoPassword(company.slug) },
    headers: await headers(),
  });
}

/** Validation messages are written for users, so they are returned as they are. */
function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new DomainError("INVALID_INPUT", parsed.error.issues[0].message);
  return parsed.data;
}

/** Public: create a demo company from the setup form and open it in the chosen role. */
export async function createCompanyAction(input: CreateCompanyInput): Promise<ActionResult> {
  const result = await toActionResult(async () => {
    const { role, ...data } = parse(createCompanySchema, input);
    if (!(await withinLimit(CREATE_COMPANY_LIMIT, clientAddress(await headers()))))
      throw new DomainError("LIMIT", "You have created several companies. Please try again in an hour.");
    const company = await db.transaction((tx) => createDemoCompany(tx, data));
    await enterDemoCompany(company, role);
    (await cookies()).set(WORKSPACE_COOKIE, company.slug, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.BETTER_AUTH_URL?.startsWith("https:") ?? false,
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
    return undefined;
  });
  if (result.ok) redirect("/dashboard");
  return result;
}

/**
 * Continue as another role in the same demo company: the company of the signed-in user, or
 * the one remembered in this browser when signed out.
 */
export async function switchRoleAction(role: Role): Promise<ActionResult> {
  const result = await toActionResult(async () => {
    const target = parse(z.enum(ROLES), role);
    const user = await getCurrentUser();
    const company = user
      ? (await db.select().from(companies).where(eq(companies.id, user.companyId)))[0]
      : await getRememberedCompany();
    if (!company) throw new DomainError("NOT_FOUND", "This company no longer exists");
    await enterDemoCompany(company, target);
    return undefined;
  });
  if (result.ok) {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }
  return result;
}

/** Open the published sample company, whichever company the visitor used before. */
export async function enterSampleCompanyAction(role: Role): Promise<ActionResult> {
  const result = await toActionResult(async () => {
    const target = parse(z.enum(ROLES), role);
    const [company] = await db.select().from(companies).where(eq(companies.slug, SAMPLE_COMPANY.slug));
    if (!company) throw new DomainError("NOT_FOUND", "The sample company is not installed");
    await enterDemoCompany(company, target);
    return undefined;
  });
  if (result.ok) redirect("/dashboard");
  return result;
}

export async function updateCompanyAction(input: UpdateCompanyInput): Promise<ActionResult> {
  const result = await toActionResult(async () => {
    const user = await requireActionPermission("company:manage");
    const data = parse(updateCompanySchema, input);
    await db.transaction((tx) => updateCompany(tx, data, user));
    return undefined;
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
