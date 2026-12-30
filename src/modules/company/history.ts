import { asc, eq, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import * as s from "@/db/schema";
import type { ShipTo } from "@/db/schema";
import type { IndustryPack } from "@/db/packs/types";
import type { Role } from "@/lib/rbac";
import type { UserActor } from "@/modules/core/actor";
import { formatDocumentNumber } from "@/modules/core/numbering";
import { allocateFefo } from "@/modules/inventory/fefo";
import { createPurchaseOrder, submitPurchaseOrder } from "@/modules/purchasing/service";
import { MIN_DAYS_TO_EXPIRY } from "@/modules/sales/service";
import { calculateDocument } from "@/modules/tax/gst";

/**
 * Demo trading history. Deterministic for a given template and date.
 *
 * Sales orders are worked out in memory and written in bulk: posting each one through the
 * sales service takes thousands of round trips, which is too slow on a hosted database.
 * Prices, tax and batch allocation use the same functions as real orders, and the integration
 * tests check that the resulting balances agree with the ledger.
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

type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

/** Working hours in India start at 09:00; entries never lie in the future. */
const timeOfDay = (isoDate: string, hour: number, minute: number) => {
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return new Date(Math.min(Date.parse(`${isoDate}T${time}:00+05:30`), Date.now()));
};

/** Generate orders for the past `days`, and the open purchase orders of the template. */
export async function generateHistory(
  tx: Tx,
  opts: { companyId: string; actors: Record<Role, UserActor>; pack: IndustryPack; days: number },
) {
  const { companyId, actors, days } = opts;
  const rand = prng(2026);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));

  const byCode = <T extends { code: string }>(rows: T[]) => Object.fromEntries(rows.map((r) => [r.code, r]));
  const channels = byCode(
    await tx.select().from(s.salesChannels).where(eq(s.salesChannels.companyId, companyId)),
  );
  const customers = await tx.select().from(s.customers).where(eq(s.customers.companyId, companyId));
  const products = await tx.select().from(s.products).where(eq(s.products.companyId, companyId));
  const suppliers = byCode(await tx.select().from(s.suppliers).where(eq(s.suppliers.companyId, companyId)));
  const warehouses = byCode(
    await tx.select().from(s.warehouses).where(eq(s.warehouses.companyId, companyId)),
  );
  const warehouseById = new Map(Object.values(warehouses).map((w) => [w.id, w]));

  const levels = await tx
    .select({
      stockLevelId: s.stockLevels.id,
      productId: s.stockLevels.productId,
      warehouseId: s.stockLevels.warehouseId,
      batchId: s.stockLevels.batchId,
      expiryDate: s.batches.expiryDate,
      onHand: s.stockLevels.onHand,
      reserved: s.stockLevels.reserved,
    })
    .from(s.stockLevels)
    .innerJoin(s.products, eq(s.products.id, s.stockLevels.productId))
    .leftJoin(s.batches, eq(s.batches.id, s.stockLevels.batchId))
    .where(eq(s.products.companyId, companyId))
    .orderBy(asc(s.stockLevels.id));
  const levelById = new Map(levels.map((l) => [l.stockLevelId, l]));

  const orders: Insert<typeof s.salesOrders>[] = [];
  const orderLines: Insert<typeof s.salesOrderLines>[] = [];
  const allocations: Insert<typeof s.salesOrderAllocations>[] = [];
  const movements: Insert<typeof s.stockMovements>[] = [];
  const auditLogs: Insert<typeof s.auditLogs>[] = [];
  const year = new Date().getUTCFullYear();

  /* Relative share of orders per channel. */
  const mix = ["GT", "GT", "GT", "MT", "MT", "D2C", "D2C", "AMZ", "AMZ", "AMZ", "FLK", "FLK", "POS", "POS"];
  let skipped = 0;

  for (let d = days; d >= 0; d--) {
    const iso = new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);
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
      const lines = chosen.map((product) => ({
        id: crypto.randomUUID(),
        product,
        qty: b2b ? int(1, code === "GT" ? 4 : 2) * product.unitsPerCase : int(1, 4),
      }));
      const shipTo = b2b || code === "POS" ? null : pick(CITIES);
      const warehouse = warehouseById.get(channel.defaultWarehouseId!)!;

      /* The age of an order determines how far it has progressed. */
      const stage = d >= 3 ? 4 : d >= 1 ? 3 : n % 3;
      const status = (["draft", "confirmed", "packed", "shipped", "delivered"] as const)[stage];

      /* An order is confirmed completely or not at all, so allocate every line before posting any. */
      const plans = lines.map((line) => ({
        line,
        result: allocateFefo(
          levels
            .filter((l) => l.productId === line.product.id && l.warehouseId === warehouse.id)
            .map((l) => ({ ...l, available: l.onHand - l.reserved })),
          line.qty,
          { today: iso, minDaysToExpiry: MIN_DAYS_TO_EXPIRY[channel.type] },
        ),
      }));
      if (stage >= 1 && plans.some((p) => !p.result.ok)) {
        skipped++;
        continue;
      }

      const id = crypto.randomUUID();
      const number = formatDocumentNumber("sales_order", year, orders.length + 1);
      const createdBy = b2b ? actors.sales.id : null;
      const at = (minutes: number) => timeOfDay(iso, 9 + n, minutes);
      const placeOfSupply = shipTo?.stateCode ?? customer?.stateCode ?? warehouse.stateCode;
      const doc = calculateDocument(
        lines.map((l) => ({
          qty: l.qty,
          unitPriceMinor: l.product.sellingPrice,
          gstRateBps: l.product.gstRateBps,
        })),
        { intraState: placeOfSupply === warehouse.stateCode },
      );
      orders.push({
        id,
        companyId,
        number,
        channelId: channel.id,
        externalRef:
          channel.type === "marketplace" || code === "D2C" ? `${code}-${iso.replaceAll("-", "")}-${n}` : null,
        customerId: customer?.id ?? null,
        warehouseId: warehouse.id,
        status,
        orderDate: iso,
        shipTo,
        placeOfSupply,
        subtotal: doc.subtotal,
        taxTotal: doc.taxTotal,
        grandTotal: doc.grandTotal,
        createdBy,
        confirmedAt: stage >= 1 ? at(20) : null,
        shippedAt: stage >= 3 ? at(50) : null,
        createdAt: at(15),
      });
      orderLines.push(
        ...lines.map((l, i) => ({
          id: l.id,
          orderId: id,
          productId: l.product.id,
          qty: l.qty,
          unitPrice: l.product.sellingPrice,
          gstRateBps: l.product.gstRateBps,
          lineSubtotal: doc.lines[i].lineSubtotal,
          taxAmount: doc.lines[i].taxAmount,
          lineTotal: doc.lines[i].lineTotal,
        })),
      );

      if (stage >= 1) {
        for (const { line, result } of plans) {
          for (const a of result.allocations) {
            allocations.push({
              orderLineId: line.id,
              warehouseId: warehouse.id,
              batchId: a.batchId,
              qty: a.qty,
            });
            const level = levelById.get(a.stockLevelId)!;
            if (stage < 3) {
              level.reserved += a.qty;
              continue;
            }
            level.onHand -= a.qty;
            movements.push({
              productId: line.product.id,
              warehouseId: warehouse.id,
              batchId: a.batchId,
              type: "issue",
              qty: -a.qty,
              refType: "sales_order",
              refId: id,
              createdBy: actors.warehouse.id,
              createdAt: at(50),
            });
          }
        }
      }

      const steps = [
        { action: "create", actorId: createdBy, minutes: 15, data: { number } },
        { action: "confirm", actorId: actors.sales.id, minutes: 20 },
        { action: "pack", actorId: actors.warehouse.id, minutes: 35 },
        { action: "ship", actorId: actors.warehouse.id, minutes: 50 },
        { action: "deliver", actorId: actors.warehouse.id, minutes: 55 },
      ];
      auditLogs.push(
        ...steps.slice(0, stage + 1).map((step) => ({
          companyId,
          actorId: step.actorId,
          action: `sales_order.${step.action}`,
          entityType: "sales_order",
          entityId: id,
          data: step.data ?? null,
          createdAt: at(step.minutes),
        })),
      );
    }
  }

  await tx.insert(s.salesOrders).values(orders);
  await tx.insert(s.salesOrderLines).values(orderLines);
  await tx.insert(s.salesOrderAllocations).values(allocations);
  await tx.insert(s.stockMovements).values(movements);
  await tx.insert(s.auditLogs).values(auditLogs);
  await tx
    .insert(s.documentSequences)
    .values({ companyId, docType: "sales_order", year, nextValue: orders.length + 1 });
  const balances = levels.map((l) => ({ id: l.stockLevelId, on_hand: l.onHand, reserved: l.reserved }));
  await tx.execute(sql`
    update stock_levels sl set on_hand = v.on_hand, reserved = v.reserved, updated_at = now()
    from jsonb_to_recordset(${JSON.stringify(balances)}::jsonb) as v(id uuid, on_hand int, reserved int)
    where sl.id = v.id
  `);

  const productId = Object.fromEntries(products.map((p) => [p.sku, p.id]));
  for (const po of opts.pack.openPurchases) {
    const draft = await createPurchaseOrder(tx, {
      supplierId: suppliers[po.supplier].id,
      warehouseId: warehouses[po.warehouse].id,
      lines: po.lines.map((l) => ({ productId: productId[l.sku], qty: l.qty })),
      actor: actors.purchasing,
    });
    await submitPurchaseOrder(tx, draft.id, actors.purchasing);
  }
  return { created: orders.length, skipped };
}
