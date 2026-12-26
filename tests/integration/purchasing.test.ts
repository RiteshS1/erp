import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { batches, purchaseOrderLines, purchaseOrders, suppliers } from "@/db/schema";
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  createPurchaseOrder,
  receiveGoods,
  rejectPurchaseOrder,
  submitPurchaseOrder,
} from "@/modules/purchasing/service";
import { getProduct, getActor, getWarehouse, stockOf } from "./helpers";
import type { UserActor } from "@/modules/core/actor";

let buyer: UserActor;
let finance: UserActor;
let warehouseUser: UserActor;
let krunch: typeof suppliers.$inferSelect; /* Maharashtra supplier */
let fizz: typeof suppliers.$inferSelect; /* UP supplier */

beforeAll(async () => {
  buyer = await getActor("purchasing@aurora.test");
  finance = await getActor("finance@aurora.test");
  warehouseUser = await getActor("warehouse@aurora.test");
  [krunch] = await db.select().from(suppliers).where(eq(suppliers.code, "SUP-KRN"));
  [fizz] = await db.select().from(suppliers).where(eq(suppliers.code, "SUP-FZB"));
});

async function linesOf(poId: string) {
  return db.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, poId));
}

describe("procure-to-pay", () => {
  it("small PO is auto-approved on submit", async () => {
    const p = await getProduct("SNK-CHIP-50");
    const wh = await getWarehouse("BHW-DC");
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: krunch.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 480 }],
        actor: buyer,
      }),
    );
    expect(po.number).toMatch(/^PO-\d{4}-\d{6}$/);
    expect(po.grandTotal).toBe(480 * 1100 * 1.12); /* cost ₹11 + 12% GST */
    expect(await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer))).toBe("approved");
  });

  it("large PO needs approval from someone other than its creator", async () => {
    const p = await getProduct("BEV-COLA-750");
    const wh = await getWarehouse("BHW-DC");
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: fizz.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 4800 }],
        actor: buyer,
      }),
    );
    expect(po.grandTotal).toBeGreaterThanOrEqual(1_00_000_00);
    expect(await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer))).toBe("pending_approval");

    await expect(db.transaction((tx) => approvePurchaseOrder(tx, po.id, buyer))).rejects.toThrow(
      /raised yourself/,
    );
    await expect(
      db.transaction((tx) => receiveGoods(tx, { poId: po.id, lines: [], actor: warehouseUser })),
    ).rejects.toThrow(/Cannot receive/);

    await db.transaction((tx) => approvePurchaseOrder(tx, po.id, finance));
    const [after] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, po.id));
    expect(after).toMatchObject({ status: "approved", approvedBy: finance.id });
  });

  it("rejecting sends the PO back to draft", async () => {
    const p = await getProduct("BEV-COLA-750");
    const wh = await getWarehouse("BHW-DC");
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: fizz.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 5000 }],
        actor: buyer,
      }),
    );
    await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer));
    await db.transaction((tx) => rejectPurchaseOrder(tx, po.id, finance, "Negotiate a better price"));
    const [after] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, po.id));
    expect(after.status).toBe("draft");
  });

  it("receives partially, then fully, creating batches and stock", async () => {
    const p = await getProduct("SNK-NMK-200");
    const wh = await getWarehouse("BLR-RDC");
    const before = await stockOf(p.id, wh.id);
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: krunch.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 300 }],
        actor: buyer,
      }),
    );
    /* inter-state: Maharashtra supplier -> Karnataka warehouse */
    await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer));
    const [line] = await linesOf(po.id);

    const first = await db.transaction((tx) =>
      receiveGoods(tx, {
        poId: po.id,
        lines: [{ poLineId: line.id, qty: 120, batchNo: "KRN-2612-A", expiryDate: "2027-05-01" }],
        actor: warehouseUser,
      }),
    );
    expect(first.status).toBe("partially_received");
    expect(first.grn.number).toMatch(/^GRN-/);
    expect((await stockOf(p.id, wh.id)).onHand).toBe(before.onHand + 120);

    const second = await db.transaction((tx) =>
      receiveGoods(tx, {
        poId: po.id,
        lines: [{ poLineId: line.id, qty: 180, batchNo: "KRN-2612-B", expiryDate: "2027-05-20" }],
        actor: warehouseUser,
      }),
    );
    expect(second.status).toBe("received");
    expect((await stockOf(p.id, wh.id)).onHand).toBe(before.onHand + 300);
    const created = await db.select().from(batches).where(eq(batches.productId, p.id));
    expect(created.map((b) => b.batchNo)).toEqual(expect.arrayContaining(["KRN-2612-A", "KRN-2612-B"]));
  });

  it("blocks over-receipt and missing expiry, leaving stock untouched", async () => {
    const p = await getProduct("SNK-CHIP-150");
    const wh = await getWarehouse("DEL-RDC");
    const before = await stockOf(p.id, wh.id);
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: krunch.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 48 }],
        actor: buyer,
      }),
    );
    await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer));
    const [line] = await linesOf(po.id);

    await expect(
      db.transaction((tx) =>
        receiveGoods(tx, {
          poId: po.id,
          lines: [{ poLineId: line.id, qty: 49, batchNo: "X1", expiryDate: "2027-01-01" }],
          actor: warehouseUser,
        }),
      ),
    ).rejects.toThrow(/more than ordered/);
    await expect(
      db.transaction((tx) =>
        receiveGoods(tx, {
          poId: po.id,
          lines: [{ poLineId: line.id, qty: 10, batchNo: "X1" }],
          actor: warehouseUser,
        }),
      ),
    ).rejects.toThrow(/expiry date is required/);
    expect((await stockOf(p.id, wh.id)).onHand).toBe(before.onHand);
  });

  it("can't cancel after goods arrive", async () => {
    const p = await getProduct("HC-DTRG-1K"); /* non-perishable: no expiry needed */
    const wh = await getWarehouse("BHW-DC");
    const po = await db.transaction((tx) =>
      createPurchaseOrder(tx, {
        supplierId: krunch.id,
        warehouseId: wh.id,
        lines: [{ productId: p.id, qty: 40 }],
        actor: buyer,
      }),
    );
    await db.transaction((tx) => submitPurchaseOrder(tx, po.id, buyer));
    const [line] = await linesOf(po.id);
    await db.transaction((tx) =>
      receiveGoods(tx, {
        poId: po.id,
        lines: [{ poLineId: line.id, qty: 20, batchNo: "SPK-1" }],
        actor: warehouseUser,
      }),
    );
    await expect(db.transaction((tx) => cancelPurchaseOrder(tx, po.id, buyer))).rejects.toThrow(
      /Cannot cancel/,
    );
  });
});
