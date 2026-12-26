/** Resets a non-production database and loads the sample company. */
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { provisionCompany } from "@/modules/company/provision";
import { SAMPLE_COMPANY } from "./seed-data";

export async function seed(opts: { history?: boolean } = {}) {
  if (process.env.NODE_ENV === "production" || /prod/i.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("Refusing to seed what looks like a production database");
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
      historyDays: opts.history === false ? 0 : 45,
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
