import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { stockMovements, stockTransfers } from "@/db/schema";
import { InsufficientStockError } from "@/lib/errors";
import {
  adjustStock,
  createTransfer,
  dispatchTransfer,
  moveStock,
  receiveTransfer,
  reserveFefo,
} from "@/modules/inventory/service";
import { getProduct, getActor, getWarehouse, stockOf } from "./helpers";
import type { UserActor } from "@/modules/core/actor";

const today = new Date().toISOString().slice(0, 10);
let admin: UserActor;

beforeAll(async () => {
  admin = await getActor("admin@aurora.test");
});

describe("stock ledger", () => {
  it("keeps the balance equal to the sum of movements", async () => {
    const p = await getProduct("HC-DTRG-1K");
    const wh = await getWarehouse("DEL-RDC");
    const before = await stockOf(p.id, wh.id);

    await db.transaction((tx) =>
      moveStock(tx, {
        productId: p.id,
        warehouseId: wh.id,
        batchId: null,
        qty: 25,
        type: "receipt",
        actor: admin,
      }),
    );

    const after = await stockOf(p.id, wh.id);
    expect(after.onHand).toBe(before.onHand + 25);
    const [ledger] = await db.execute<{ total: number }>(
      sql`select coalesce(sum(qty),0)::int as total from stock_movements where product_id = ${p.id} and warehouse_id = ${wh.id}`,
    );
    expect(Number(ledger.total)).toBe(after.onHand);
  });

  it("refuses to take stock below zero (database CHECK constraint)", async () => {
    const p = await getProduct("SNK-CHIP-50");
    const wh = await getWarehouse("PUN-ST1");
    const { onHand, rows } = await stockOf(p.id, wh.id);

    await expect(
      db.transaction((tx) =>
        moveStock(tx, {
          productId: p.id,
          warehouseId: wh.id,
          batchId: rows[0].batchId,
          qty: -(onHand + 1),
          type: "issue",
          actor: admin,
        }),
      ),
    ).rejects.toBeInstanceOf(InsufficientStockError);
    expect((await stockOf(p.id, wh.id)).onHand).toBe(onHand); /* whole transaction rolled back */
  });

  it("requires a reason for adjustments and writes an audit entry", async () => {
    const p = await getProduct("BIS-GLU-100");
    const wh = await getWarehouse("MUM-DS1");
    const { rows } = await stockOf(p.id, wh.id);
    await expect(
      db.transaction((tx) =>
        adjustStock(tx, {
          productId: p.id,
          warehouseId: wh.id,
          batchId: rows[0].batchId,
          qty: -2,
          reason: " ",
          actor: admin,
        }),
      ),
    ).rejects.toThrow(/reason/i);
    await db.transaction((tx) =>
      adjustStock(tx, {
        productId: p.id,
        warehouseId: wh.id,
        batchId: rows[0].batchId,
        qty: -2,
        reason: "Damaged in handling",
        actor: admin,
      }),
    );
    const moves = await db
      .select()
      .from(stockMovements)
      .where(eq(stockMovements.reason, "Damaged in handling"));
    expect(moves).toHaveLength(1);
  });
});

describe("reservations under concurrency", () => {
  it("never sells the last unit twice", async () => {
    const p = await getProduct("PC-SHMP-180");
    const wh = await getWarehouse("PUN-ST1");
    const { onHand, reserved } = await stockOf(p.id, wh.id);
    const available = onHand - reserved;

    /* 5 parallel "orders" each want 40% of what's available: at most 2 can succeed. */
    const want = Math.floor(available * 0.4);
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        db.transaction((tx) => reserveFefo(tx, { productId: p.id, warehouseId: wh.id, qty: want, today })),
      ),
    );

    const ok = results.filter((r) => r.status === "fulfilled").length;
    expect(ok).toBe(2);
    const after = await stockOf(p.id, wh.id);
    expect(after.reserved).toBe(reserved + ok * want);
    expect(after.reserved).toBeLessThanOrEqual(after.onHand);
  });

  it("reserves the soonest-expiring batch first", async () => {
    const p = await getProduct("SNK-CHIP-150");
    const wh = await getWarehouse("BHW-DC");
    const allocations = await db.transaction((tx) =>
      reserveFefo(tx, { productId: p.id, warehouseId: wh.id, qty: 10, today }),
    );
    const { rows } = await stockOf(p.id, wh.id);
    expect(allocations).toHaveLength(1);
    /* batch A (older) expires first */
    const chosen = rows.find((r) => r.id === allocations[0].stockLevelId)!;
    expect(chosen.onHand).toBeLessThan(Math.max(...rows.map((r) => r.onHand)));
  });
});

describe("inter-warehouse transfer", () => {
  it("moves stock out on dispatch and in on receipt", async () => {
    const p = await getProduct("BEV-COLA-750");
    const from = await getWarehouse("BHW-DC");
    const to = await getWarehouse("DEL-RDC");
    const fromBefore = await stockOf(p.id, from.id);
    const toBefore = await stockOf(p.id, to.id);

    const transfer = await db.transaction((tx) =>
      createTransfer(tx, {
        fromWarehouseId: from.id,
        toWarehouseId: to.id,
        lines: [{ productId: p.id, qty: 120 }],
        actor: admin,
      }),
    );
    expect(transfer.number).toMatch(/^ST-\d{4}-\d{6}$/);

    await db.transaction((tx) => dispatchTransfer(tx, transfer.id, admin, today));
    expect((await stockOf(p.id, from.id)).onHand).toBe(fromBefore.onHand - 120);
    expect((await stockOf(p.id, to.id)).onHand).toBe(toBefore.onHand); /* in transit: in neither warehouse */

    await db.transaction((tx) => receiveTransfer(tx, transfer.id, admin));
    expect((await stockOf(p.id, to.id)).onHand).toBe(toBefore.onHand + 120);

    const [t] = await db.select().from(stockTransfers).where(eq(stockTransfers.id, transfer.id));
    expect(t.status).toBe("received");
    await expect(db.transaction((tx) => receiveTransfer(tx, transfer.id, admin))).rejects.toThrow(
      /Cannot receive/,
    );
  });
});
