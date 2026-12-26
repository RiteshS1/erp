import { boolean, check, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { id, money, timestamps } from "./_helpers";

export const industryEnum = pgEnum("industry", [
  "consumer_goods",
  "pharmacy",
  "electronics",
  "fashion",
  "building_materials",
]);

/**
 * Tenant. Users, master data and documents belong to exactly one company, and every query
 * is scoped by it. Also holds the branding and the settings a company can change.
 *
 * `is_demo` marks companies created for evaluation, where switching between roles is allowed.
 */
export const companies = pgTable(
  "companies",
  {
    id: id(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    industry: industryEnum().notNull(),
    /** Brand colour as #rrggbb. */
    brandColor: text().notNull(),
    /** Purchase orders at or above this value require approval by a second person. */
    approvalLimit: money().notNull(),
    isDemo: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [
    check("companies_brand_color_valid", sql`${t.brandColor} ~ '^#[0-9a-f]{6}$'`),
    check("companies_approval_limit_non_negative", sql`${t.approvalLimit} >= 0`),
  ],
);
