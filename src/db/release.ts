/**
 * Release step of a production deployment: applies pending migrations and installs the
 * sample company if it is missing. Existing data is never changed. Preview deployments
 * share the production database and are skipped.
 *
 * Migrations must be backward compatible, because the previous version of the application
 * serves traffic until the deployment completes.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { provisionCompany } from "@/modules/company/provision";
import * as schema from "./schema";
import { SAMPLE_COMPANY, SAMPLE_HISTORY_DAYS } from "./seed-data";

async function release() {
  if (process.env.VERCEL_ENV !== "production") {
    console.log("Release: not a production deployment, skipped");
    return;
  }
  /* Migrations need a direct connection rather than a transaction pooler. */
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const db = drizzle(client, { schema, casing: "snake_case" });
    const [{ server_version: version }] = await client`show server_version`;
    const region = /\.([a-z]+-[a-z]+-\d)\./.exec(new URL(url).hostname)?.[1] ?? "unknown region";
    console.log(`Release: PostgreSQL ${version}, ${region}`);
    if (Number.parseInt(version, 10) < 18) throw new Error("PostgreSQL 18 or later is required");

    await migrate(db, { migrationsFolder: "./drizzle" });
    console.log("Release: migrations applied");

    const installed = await db.$count(schema.companies, eq(schema.companies.slug, SAMPLE_COMPANY.slug));
    if (installed) return;
    const { orders } = await db.transaction((tx) =>
      provisionCompany(tx, {
        ...SAMPLE_COMPANY,
        industry: "consumer_goods",
        historyDays: SAMPLE_HISTORY_DAYS,
      }),
    );
    console.log(`Release: installed ${SAMPLE_COMPANY.name} with ${orders} orders`);
  } finally {
    await client.end();
  }
}

release()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
