import { eq, gt, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import { companies } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { audit } from "@/modules/core/audit";
import type { UserActor } from "@/modules/core/actor";
import { provisionCompany } from "./provision";
import type { CreateCompanyInput, UpdateCompanyInput } from "./schema";

/** Upper bound on public company creation, to protect the database of a hosted demo. */
const MAX_COMPANIES_PER_HOUR = 40;
export const DEMO_HISTORY_DAYS = 21;

/** URL-safe identifier with a random suffix, so equal names do not collide. */
export function companySlug(name: string): string {
  const base = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return `${base || "company"}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createDemoCompany(tx: Tx, input: Omit<CreateCompanyInput, "role">) {
  const recent = await tx.$count(companies, gt(companies.createdAt, sql`now() - interval '1 hour'`));
  if (recent >= MAX_COMPANIES_PER_HOUR)
    throw new DomainError("LIMIT", "Many companies were created in the last hour. Please try again later.");
  const { company } = await provisionCompany(tx, {
    ...input,
    slug: companySlug(input.name),
    historyDays: DEMO_HISTORY_DAYS,
  });
  return company;
}

export async function updateCompany(tx: Tx, input: UpdateCompanyInput, actor: UserActor) {
  const [before] = await tx.select().from(companies).where(eq(companies.id, actor.companyId)).for("update");
  const values = {
    name: input.name,
    brandColor: input.brandColor,
    approvalLimit: input.approvalLimit * 100,
  };
  await tx.update(companies).set(values).where(eq(companies.id, actor.companyId));
  await audit(tx, actor, {
    action: "company.update",
    entityType: "company",
    entityId: actor.companyId,
    data: {
      before: { name: before.name, brandColor: before.brandColor, approvalLimit: before.approvalLimit },
      after: values,
    },
  });
}
