import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import {
  customers,
  salesChannels,
  salesOrderAllocations,
  salesOrderLines,
  salesOrders,
  stockMovements,
} from "@/db/schema";
import { DEMO_CHANNEL_API_KEY } from "@/db/seed-data";
import { authenticateChannel, ingestChannelOrder, type ChannelOrderPayload } from "@/modules/sales/ingest";
import {
  cancelSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  deliverSalesOrder,
  packSalesOrder,
  shipSalesOrder,
} from "@/modules/sales/service";
import { getProduct, getUserId, getWarehouse, stockOf } from "./helpers";

const today = new Date().toISOString().slice(0, 10);
let actor: string;
let gt: typeof salesChannels.$inferSelect;
let amz: typeof salesChannels.$inferSelect;
let distributorMH: typeof customers.$inferSelect;
let distributorDL: typeof customers.$inferSelect;

beforeAll(async () => {
  actor = await getUserId("sales@aurora.test");
  [gt] = await db.select().from(salesChannels).where(eq(salesChannels.code, "GT"));
  [amz] = await db.select().from(salesChannels).where(eq(salesChannels.code, "AMZ"));
  [distributorMH] = await db.select().from(customers).where(eq(customers.code, "DST-MUM-01"));
  [distributorDL] = await db.select().from(customers).where(eq(customers.code, "DST-DEL-01"));
});

describe("sales order lifecycle", () => {
  it("draft -> confirm reserves stock -> ship issues it -> deliver", async () => {
    const p = await getProduct("BIS-CRM-120");
    const wh = await getWarehouse("BHW-DC");
    const before = await stockOf(p.id, wh.id);

    const order = await db.transaction((tx) =>
      createSalesOrder(tx, {
        channelId: gt.id,
        customerId: distributorMH.id,
        lines: [{ productId: p.id, qty: 480 }],
        actorId: actor,
      }),
    );
    expect(order.number).toMatch(/^SO-\d{4}-\d{6}$/);
    expect(order.status).toBe("draft");
    expect((await stockOf(p.id, wh.id)).reserved).toBe(before.reserved); /* drafts reserve nothing */

    await db.transaction((tx) => confirmSalesOrder(tx, order.id, actor, today));
    const afterConfirm = await stockOf(p.id, wh.id);
    expect(afterConfirm.reserved).toBe(before.reserved + 480);
    expect(afterConfirm.onHand).toBe(before.onHand); /* reserved, not moved */

    await db.transaction((tx) => packSalesOrder(tx, order.id, actor));
    await db.transaction((tx) => shipSalesOrder(tx, order.id, actor));
    const afterShip = await stockOf(p.id, wh.id);
    expect(afterShip.onHand).toBe(before.onHand - 480);
    expect(afterShip.reserved).toBe(before.reserved);

    const issues = await db.select().from(stockMovements).where(eq(stockMovements.refId, order.id));
    expect(issues.reduce((a, m) => a + m.qty, 0)).toBe(-480);

    await db.transaction((tx) => deliverSalesOrder(tx, order.id, actor));
    const [final] = await db.select().from(salesOrders).where(eq(salesOrders.id, order.id));
    expect(final.status).toBe("delivered");
  });

  it("snapshots price and charges CGST+SGST within the state, IGST across states", async () => {
    const p = await getProduct("PC-SOAP-100"); /* ₹36.00, 18% */
    const intra = await db.transaction((tx) =>
      createSalesOrder(tx, {
        channelId: gt.id,
        customerId: distributorMH.id,
        lines: [{ productId: p.id, qty: 100 }],
        actorId: actor,
      }),
    );
    expect(intra.subtotal).toBe(360000);
    expect(intra.taxTotal).toBe(64800);
    expect(intra.placeOfSupply).toBe("27");

    const inter = await db.transaction((tx) =>
      createSalesOrder(tx, {
        channelId: gt.id,
        customerId: distributorDL.id,
        lines: [{ productId: p.id, qty: 100 }],
        actorId: actor,
      }),
    );
    expect(inter.placeOfSupply).toBe("07");
    expect(inter.taxTotal).toBe(64800); /* same amount, different tax heads (IGST) */
  });

  it("refuses prices above MRP", async () => {
    const p = await getProduct("PC-SOAP-100");
    await expect(
      db.transaction((tx) =>
        createSalesOrder(tx, {
          channelId: gt.id,
          customerId: distributorMH.id,
          lines: [{ productId: p.id, qty: 1, unitPrice: p.mrp + 1 }],
          actorId: actor,
        }),
      ),
    ).rejects.toThrow(/MRP/);
  });

  it("confirming fails atomically when any line is short — no partial reservation", async () => {
    const ok = await getProduct("HC-DISH-500");
    const scarce = await getProduct("PC-SHMP-180");
    const wh = await getWarehouse("BHW-DC");
    const okBefore = await stockOf(ok.id, wh.id);

    const order = await db.transaction((tx) =>
      createSalesOrder(tx, {
        channelId: gt.id,
        customerId: distributorMH.id,
        lines: [
          { productId: ok.id, qty: 10 },
          { productId: scarce.id, qty: 9_999_999 },
        ],
        actorId: actor,
      }),
    );
    await expect(db.transaction((tx) => confirmSalesOrder(tx, order.id, actor, today))).rejects.toThrow(
      /short by/,
    );
    expect((await stockOf(ok.id, wh.id)).reserved).toBe(okBefore.reserved);
    const [still] = await db.select().from(salesOrders).where(eq(salesOrders.id, order.id));
    expect(still.status).toBe("draft");
  });

  it("cancelling a confirmed order releases its reservation", async () => {
    const p = await getProduct("STP-OIL-1L");
    const wh = await getWarehouse("BHW-DC");
    const before = await stockOf(p.id, wh.id);
    const order = await db.transaction((tx) =>
      createSalesOrder(tx, {
        channelId: gt.id,
        customerId: distributorMH.id,
        lines: [{ productId: p.id, qty: 50 }],
        actorId: actor,
      }),
    );
    await db.transaction((tx) => confirmSalesOrder(tx, order.id, actor, today));
    await db.transaction((tx) => cancelSalesOrder(tx, order.id, actor, "Customer changed mind"));
    expect((await stockOf(p.id, wh.id)).reserved).toBe(before.reserved);
    await expect(db.transaction((tx) => shipSalesOrder(tx, order.id, actor))).rejects.toThrow(/Cannot ship/);
  });
});

describe("marketplace order ingestion", () => {
  const payload = (ref: string): ChannelOrderPayload => ({
    externalRef: ref,
    shipTo: { name: "Riya K", line1: "12 MG Road", city: "Pune", stateCode: "27", pincode: "411001" },
    lines: [
      { sku: "SNK-CHIP-150", qty: 2, unitPrice: "45.00" },
      { sku: "BEV-COLA-750", qty: 6 },
    ],
  });

  it("authenticates with the channel API key", async () => {
    expect(await authenticateChannel("AMZ", DEMO_CHANNEL_API_KEY)).not.toBeNull();
    expect(await authenticateChannel("AMZ", "wrong-key")).toBeNull();
    expect(await authenticateChannel("GT", DEMO_CHANNEL_API_KEY)).toBeNull(); /* GT has no API access */
  });

  it("creates and auto-confirms the order once, even when the webhook is retried concurrently", async () => {
    const results = await Promise.all(
      Array.from({ length: 4 }, () => ingestChannelOrder(amz.id, payload("402-1234567-0000001"), today)),
    );
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(new Set(results.map((r) => r.order.id)).size).toBe(1);
    expect(results.every((r) => r.order.status === "confirmed")).toBe(true);

    const [order] = await db.select().from(salesOrders).where(eq(salesOrders.id, results[0].order.id));
    expect(order.status).toBe("confirmed");
    const lines = await db.select().from(salesOrderLines).where(eq(salesOrderLines.orderId, order.id));
    expect(lines).toHaveLength(2);
    expect(lines.find((l) => l.qty === 2)!.unitPrice).toBe(4500);
    const allocs = await db.select().from(salesOrderAllocations);
    expect(allocs.length).toBeGreaterThan(0);
  });

  it("rejects unknown SKUs without creating anything", async () => {
    const bad = { ...payload("402-1234567-0000002"), lines: [{ sku: "NOPE-1", qty: 1 }] };
    await expect(ingestChannelOrder(amz.id, bad, today)).rejects.toThrow(/Unknown SKU/);
    const rows = await db
      .select()
      .from(salesOrders)
      .where(eq(salesOrders.externalRef, "402-1234567-0000002"));
    expect(rows).toHaveLength(0);
  });
});
