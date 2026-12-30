/** Erases a local database and loads the sample company. Hosted databases are refused. */
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { env } from "@/lib/env";
import { provisionCompany } from "@/modules/company/provision";
import { SAMPLE_COMPANY, SAMPLE_HISTORY_DAYS } from "./seed-data";

export async function seed(opts: { history?: boolean } = {}) {
  const { hostname } = new URL(env.DATABASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    throw new Error(`Refusing to erase the database on ${hostname}: seeding is for local databases only`);
  }

  const tables = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public' and tablename not like '__drizzle%'`,
  );
  if (tables.length) {
    await db.execute(
      sql.raw(`truncate table ${tables.map((t) => `"${t.tablename}"`).join(", ")} restart identity cascade`),
    );
  }

  return db.transaction((tx) =>
    provisionCompany(tx, {
      ...SAMPLE_COMPANY,
      industry: "consumer_goods",
      historyDays: opts.history === false ? 0 : SAMPLE_HISTORY_DAYS,
    }),
  );
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seed()
    .then(({ company, orders, products }) => {
      console.log(`Seeded ${company.name}: ${products} products, ${orders} orders`);
      process.exit(0);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
