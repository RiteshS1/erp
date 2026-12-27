import { eq, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import * as s from "@/db/schema";
import type { ShipTo } from "@/db/schema";
import type { IndustryPack } from "@/db/packs/types";
import { DomainError } from "@/lib/errors";
import type { Role } from "@/lib/rbac";
import type { Actor, UserActor } from "@/modules/core/actor";
import { createPurchaseOrder, submitPurchaseOrder } from "@/modules/purchasing/service";
import {
  confirmSalesOrder,
  createSalesOrder,
  deliverSalesOrder,
  packSalesOrder,
  shipSalesOrder,
} from "@/modules/sales/service";

/**
 * Demo trading history, produced through the application services so that generated records
 * follow the same rules as real ones. Deterministic for a given template and date. Each
 * order runs in its own savepoint; one that cannot be fulfilled is skipped.
 */
function prng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

const CITIES: ShipTo[] = [
  { name: "Riya Kulkarni", line1: "14 FC Road", city: "Pune", stateCode: "27", pincode: "411004" },
  { name: "Arjun Mehta", line1: "22 Linking Rd", city: "Mumbai", stateCode: "27", pincode: "400050" },
  { name: "Neha Sharma", line1: "8 Lajpat Nagar", city: "New Delhi", stateCode: "07", pincode: "110024" },
  { name: "Karthik Rao", line1: "5 Indiranagar", city: "Bengaluru", stateCode: "29", pincode: "560038" },
  { name: "Priya Nair", line1: "3 Banjara Hills", city: "Hyderabad", stateCode: "36", pincode: "500034" },
];

/** Generate orders for the past `days`, and the open purchase orders of the template. */
export async function generateHistory(
  db: Tx,
  opts: { companyId: string; actors: Record<Role, UserActor>; pack: IndustryPack; days: number },
) {
  const { companyId, actors, days } = opts;
  const system: Actor = { id: null, companyId };
  const rand = prng(2026);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));

  const byCode = <T extends { code: string }>(rows: T[]) => Object.fromEntries(rows.map((r) => [r.code, r]));
  const channels = byCode(
    await db.select().from(s.salesChannels).where(eq(s.salesChannels.companyId, companyId)),
  );
  const customers = await db.select().from(s.customers).where(eq(s.customers.companyId, companyId));
  const products = await db.select().from(s.products).where(eq(s.products.companyId, companyId));
  const suppliers = byCode(await db.select().from(s.suppliers).where(eq(s.suppliers.companyId, companyId)));
  const warehouses = byCode(
    await db.select().from(s.warehouses).where(eq(s.warehouses.companyId, companyId)),
  );

  /* Lets this transaction move ledger and audit entries to the day of their order. */
  await db.execute(sql`select set_config('erp.backdating', 'on', true)`);

  /* Relative share of orders per channel. */
  const mix = ["GT", "GT", "GT", "MT", "MT", "D2C", "D2C", "AMZ", "AMZ", "AMZ", "FLK", "FLK", "POS", "POS"];
  let created = 0;
  let skipped = 0;

  for (let d = days; d >= 0; d--) {
    const date = new Date(Date.now() - d * 86_400_000);
    const iso = date.toISOString().slice(0, 10);
    const ordersToday = int(3, 6);
    for (let n = 0; n < ordersToday; n++) {
      const code = pick(mix);
      const channel = channels[code];
      const b2b = channel.type === "b2b";
      const customer = b2b
        ? pick(
            customers.filter((c) => (code === "GT" ? c.type === "distributor" : c.type === "modern_trade")),
          )
        : code === "POS"
          ? customers.find((c) => c.type === "consumer")!
          : null;
      const lineCount = b2b ? int(2, 4) : int(1, 2);
      const chosen = [...products].sort(() => rand() - 0.5).slice(0, lineCount);
      const lines = chosen.map((p) => ({
        productId: p.id,
        qty: b2b ? int(1, code === "GT" ? 4 : 2) * p.unitsPerCase : int(1, 4),
      }));

      try {
        await db.transaction(async (tx) => {
          const order = await createSalesOrder(tx, {
            channelId: channel.id,
            customerId: customer?.id ?? null,
            shipTo: b2b || code === "POS" ? null : pick(CITIES),
            externalRef:
              channel.type === "marketplace" || code === "D2C"
                ? `${code}-${iso.replaceAll("-", "")}-${n}`
                : null,
            lines,
            actor: b2b ? actors.sales : system,
          });
          /* The age of an order determines how far it has progressed. */
          if (!(d === 0 && n % 3 === 0)) await confirmSalesOrder(tx, order.id, actors.sales, iso);
          if (d >= 1 || (d === 0 && n % 3 === 2)) await packSalesOrder(tx, order.id, actors.warehouse);
          if (d >= 1) await shipSalesOrder(tx, order.id, actors.warehouse);
          if (d >= 3) await deliverSalesOrder(tx, order.id, actors.warehouse);
          const ts = new Date(`${iso}T${String(9 + n).padStart(2, "0")}:15:00+05:30`);
          await tx
            .update(s.salesOrders)
            .set({ orderDate: iso, createdAt: ts })
            .where(eq(s.salesOrders.id, order.id));
          await tx.execute(
            sql`update audit_logs set created_at = ${ts.toISOString()} where entity_id = ${order.id}`,
          );
          await tx.execute(
            sql`update stock_movements set created_at = ${ts.toISOString()} where ref_id = ${order.id}`,
          );
        });
        created++;
      } catch (err) {
        if (!(err instanceof DomainError)) throw err;
        skipped++; /* insufficient stock */
      }
    }
  }

  const productId = Object.fromEntries(products.map((p) => [p.sku, p.id]));
  for (const po of opts.pack.openPurchases) {
    const draft = await createPurchaseOrder(db, {
      supplierId: suppliers[po.supplier].id,
      warehouseId: warehouses[po.warehouse].id,
      lines: po.lines.map((l) => ({ productId: productId[l.sku], qty: l.qty })),
      actor: actors.purchasing,
    });
    await submitPurchaseOrder(db, draft.id, actors.purchasing);
  }

  await db.execute(sql`select set_config('erp.backdating', 'off', true)`);
  return { created, skipped };
}
