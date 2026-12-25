/**
 * Seed: wipes and repopulates a NON-production database with demo data.
 *   pnpm db:seed        (dev DB)
 *   pnpm db:seed:test   (test DB, also run by Playwright global-setup)
 */
import { createHash } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { getOrCreateBatch, moveStock } from "@/modules/inventory/service";
import { seedHistory } from "./seed-history";
import {
  CHANNELS,
  CUSTOMERS,
  DEMO_CHANNEL_API_KEY,
  DEMO_PASSWORD,
  PRODUCTS,
  SUPPLIERS,
  USERS,
  WAREHOUSES,
} from "./seed-data";

export async function seed(opts: { history?: boolean } = {}) {
  if (process.env.NODE_ENV === "production" || /prod/i.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("Refusing to seed what looks like a production database");
  }

  // Wipe every table (CASCADE follows foreign keys). Order doesn't matter with one TRUNCATE.
  const tables = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public' and tablename not like '__drizzle%'`,
  );
  if (tables.length) {
    await db.execute(
      sql.raw(`truncate table ${tables.map((t) => `"${t.tablename}"`).join(", ")} restart identity cascade`),
    );
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  for (const u of USERS) {
    const id = crypto.randomUUID();
    await db.insert(s.user).values({ id, name: u.name, email: u.email, role: u.role, emailVerified: true });
    await db.insert(s.account).values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: passwordHash,
    });
  }
  const [admin] = await db
    .select({ id: s.user.id })
    .from(s.user)
    .where(sql`${s.user.email} = 'admin@aurora.test'`);

  const warehouses = await db
    .insert(s.warehouses)
    .values([...WAREHOUSES])
    .returning();
  const whByCode = Object.fromEntries(warehouses.map((w) => [w.code, w]));

  const products = await db
    .insert(s.products)
    .values(PRODUCTS.map((p, i) => ({ ...p, barcode: `890${String(1000000000 + i).slice(1)}` })))
    .returning();

  await db.insert(s.suppliers).values([...SUPPLIERS]);
  await db.insert(s.customers).values([...CUSTOMERS]);
  await db.insert(s.salesChannels).values(
    CHANNELS.map((c) => ({
      code: c.code,
      name: c.name,
      type: c.type,
      defaultWarehouseId: whByCode[c.warehouse].id,
      apiKeyHash: c.code === "AMZ" ? createHash("sha256").update(DEMO_CHANNEL_API_KEY).digest("hex") : null,
    })),
  );

  // Opening stock: two batches per product at the central DC (different expiries
  // so FEFO is visible), smaller quantities at the regional DCs and stores.
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

  await db.transaction(async (tx) => {
    for (const [i, p] of products.entries()) {
      const life = p.shelfLifeDays ?? 3650;
      const batchA = await getOrCreateBatch(tx, {
        productId: p.id,
        batchNo: `B${2600 + i}A`,
        mfgDate: iso(addDays(today, -Math.floor(life * 0.6))),
        expiryDate: p.shelfLifeDays ? iso(addDays(today, Math.floor(life * 0.4))) : null,
      });
      const batchB = await getOrCreateBatch(tx, {
        productId: p.id,
        batchNo: `B${2600 + i}B`,
        mfgDate: iso(addDays(today, -10)),
        expiryDate: p.shelfLifeDays ? iso(addDays(today, life - 10)) : null,
      });
      const base = Math.max(p.reorderPoint, 500);
      const plan: [string, string, number][] = [
        ["BHW-DC", batchA, base],
        ["BHW-DC", batchB, base * 3],
        ["DEL-RDC", batchB, Math.round(base * 0.8)],
        ["BLR-RDC", batchB, i % 4 === 0 ? Math.round(p.reorderPoint * 0.3) : base], // some low-stock lines
        ["MUM-DS1", batchB, 60 + i * 5],
        ["PUN-ST1", batchB, 40 + i * 3],
      ];
      for (const [code, batchId, qty] of plan) {
        await moveStock(tx, {
          productId: p.id,
          warehouseId: whByCode[code].id,
          batchId,
          qty,
          type: "receipt",
          refType: "opening_balance",
          reason: "Opening balance",
          actorId: admin.id,
        });
      }
    }
  });

  // Integration tests skip history for speed and predictable stock numbers.
  const history = opts.history === false ? { orders: 0 } : await seedHistory();

  return { users: USERS.length, products: products.length, warehouses: warehouses.length, ...history };
}

// Run directly (not when imported by tests).
if (process.argv[1]?.endsWith("seed.ts")) {
  seed()
    .then((r) => {
      console.log("✅ Seeded", r);
      process.exit(0);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
