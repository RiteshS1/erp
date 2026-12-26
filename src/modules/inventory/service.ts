import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import type { DbOrTx, Tx } from "@/db";
import { batches, stockLevels, stockMovements, stockTransferLines, stockTransfers } from "@/db/schema";
import { DomainError, InsufficientStockError, InvalidTransitionError, PG, pgErrorCode } from "@/lib/errors";
import { audit } from "@/modules/core/audit";
import { nextDocumentNumber } from "@/modules/core/numbering";
import { allocateFefo, type Allocation } from "./fefo";

/**
 * STOCK RULES. No other module writes to the stock tables.
 *
 * Two numbers matter: `on_hand` is what is in the building, `reserved` is what is promised.
 * What can be sold is the difference. Two problems are solved here:
 *  - History: each change adds a line to the ledger (moveStock).
 *  - Races: rows are locked before they are read, so a carton is never promised twice (reserveFefo).
 * Interview guide: docs/interview/02-postgres-and-sql.md
 */
type MovementType = (typeof stockMovements.$inferInsert)["type"];

export type MoveStockInput = {
  productId: string;
  warehouseId: string;
  batchId: string | null;
  qty: number; // signed
  type: MovementType;
  refType?: string;
  refId?: string;
  reason?: string;
  actorId: string | null;
};

/**
 * THE one function that changes physical stock. Every receipt, shipment,
 * transfer and adjustment goes through here, so the ledger row and the balance
 * update always happen together, in the caller's transaction.
 *
 * A single atomic UPSERT (`on_hand = on_hand + qty`) avoids the classic
 * read-modify-write race: two requests reading "10" and both writing "9".
 * If the result would go negative, the CHECK constraint aborts the statement.
 */
export async function moveStock(tx: Tx, input: MoveStockInput) {
  if (!Number.isInteger(input.qty) || input.qty === 0)
    throw new DomainError("INVALID_QTY", "Quantity must be a non-zero integer");
  try {
    if (input.qty > 0) {
      // Stock IN: the row may not exist yet (first receipt of this batch here) -> upsert.
      await tx
        .insert(stockLevels)
        .values({
          productId: input.productId,
          warehouseId: input.warehouseId,
          batchId: input.batchId,
          onHand: input.qty,
        })
        .onConflictDoUpdate({
          target: [stockLevels.productId, stockLevels.warehouseId, stockLevels.batchId],
          set: { onHand: sql`${stockLevels.onHand} + ${input.qty}`, updatedAt: new Date() },
        });
    } else {
      // Stock OUT: must be a plain UPDATE. With INSERT ... ON CONFLICT, Postgres checks
      // CHECK constraints against the proposed new row (on_hand = -qty) BEFORE it detects
      // the conflict, so every outbound movement would fail.
      const updated = await tx
        .update(stockLevels)
        .set({ onHand: sql`${stockLevels.onHand} + ${input.qty}`, updatedAt: new Date() })
        .where(
          and(
            eq(stockLevels.productId, input.productId),
            eq(stockLevels.warehouseId, input.warehouseId),
            input.batchId ? eq(stockLevels.batchId, input.batchId) : isNull(stockLevels.batchId),
          ),
        )
        .returning({ id: stockLevels.id });
      if (updated.length === 0) throw new InsufficientStockError("No stock of this item at this location");
    }
  } catch (err) {
    if (pgErrorCode(err) === PG.CHECK_VIOLATION) {
      throw new InsufficientStockError("Not enough stock on hand for this movement");
    }
    throw err;
  }
  await tx.insert(stockMovements).values({
    productId: input.productId,
    warehouseId: input.warehouseId,
    batchId: input.batchId,
    type: input.type,
    qty: input.qty,
    refType: input.refType,
    refId: input.refId,
    reason: input.reason,
    createdBy: input.actorId,
  });
}

export async function getOrCreateBatch(
  tx: DbOrTx,
  input: { productId: string; batchNo: string; mfgDate?: string | null; expiryDate?: string | null },
) {
  const [row] = await tx
    .insert(batches)
    .values(input)
    .onConflictDoUpdate({ target: [batches.productId, batches.batchNo], set: { batchNo: input.batchNo } })
    .returning({ id: batches.id });
  return row.id;
}

/**
 * Lock and read sellable stock rows for a product in a warehouse.
 * `FOR UPDATE` makes concurrent allocators of the SAME product queue up, and
 * ordering by id gives every transaction the same lock order (no deadlocks).
 */
export async function lockAvailableBatches(tx: Tx, productId: string, warehouseId: string) {
  const rows = await tx
    .select({
      stockLevelId: stockLevels.id,
      batchId: stockLevels.batchId,
      expiryDate: batches.expiryDate,
      onHand: stockLevels.onHand,
      reserved: stockLevels.reserved,
    })
    .from(stockLevels)
    .leftJoin(batches, eq(batches.id, stockLevels.batchId))
    .where(
      and(
        eq(stockLevels.productId, productId),
        eq(stockLevels.warehouseId, warehouseId),
        gt(stockLevels.onHand, 0),
      ),
    )
    .orderBy(asc(stockLevels.id))
    .for("update", { of: stockLevels });
  return rows.map((r) => ({ ...r, available: r.onHand - r.reserved }));
}

/** Reserve stock (FEFO). Reservation does NOT move stock — it earmarks it. */
export async function reserveFefo(
  tx: Tx,
  input: {
    productId: string;
    warehouseId: string;
    qty: number;
    today: string;
    minDaysToExpiry?: number;
    label?: string;
  },
): Promise<Allocation[]> {
  const available = await lockAvailableBatches(tx, input.productId, input.warehouseId);
  const result = allocateFefo(available, input.qty, {
    today: input.today,
    minDaysToExpiry: input.minDaysToExpiry,
  });
  if (!result.ok) {
    throw new InsufficientStockError(
      `Not enough sellable stock${input.label ? ` for ${input.label}` : ""}: short by ${result.shortBy}`,
    );
  }
  for (const a of result.allocations) {
    await tx
      .update(stockLevels)
      .set({ reserved: sql`${stockLevels.reserved} + ${a.qty}`, updatedAt: new Date() })
      .where(eq(stockLevels.id, a.stockLevelId));
  }
  return result.allocations;
}

export async function releaseReservation(tx: Tx, stockLevelId: string, qty: number) {
  await tx
    .update(stockLevels)
    .set({ reserved: sql`${stockLevels.reserved} - ${qty}`, updatedAt: new Date() })
    .where(eq(stockLevels.id, stockLevelId));
}

/** Find the stock_levels row id for (product, warehouse, batch). */
export async function findStockLevelId(
  tx: DbOrTx,
  productId: string,
  warehouseId: string,
  batchId: string | null,
) {
  const [row] = await tx
    .select({ id: stockLevels.id })
    .from(stockLevels)
    .where(
      and(
        eq(stockLevels.productId, productId),
        eq(stockLevels.warehouseId, warehouseId),
        batchId ? eq(stockLevels.batchId, batchId) : isNull(stockLevels.batchId),
      ),
    );
  return row?.id ?? null;
}

// ---------------------------------------------------------------------------
// Adjustments (cycle counts, damages, expiry write-offs)
// ---------------------------------------------------------------------------

export async function adjustStock(
  tx: Tx,
  input: {
    productId: string;
    warehouseId: string;
    batchId: string | null;
    qty: number;
    reason: string;
    actorId: string;
  },
) {
  if (!input.reason.trim())
    throw new DomainError("REASON_REQUIRED", "A reason is required for stock adjustments");
  await moveStock(tx, { ...input, type: "adjustment" });
  await audit(tx, {
    actorId: input.actorId,
    action: "inventory.adjust",
    entityType: "product",
    entityId: input.productId,
    data: { warehouseId: input.warehouseId, batchId: input.batchId, qty: input.qty, reason: input.reason },
  });
}

// ---------------------------------------------------------------------------
// Inter-warehouse transfers:  draft -> in_transit -> received
// ---------------------------------------------------------------------------

export async function createTransfer(
  tx: Tx,
  input: {
    fromWarehouseId: string;
    toWarehouseId: string;
    lines: { productId: string; qty: number }[];
    notes?: string;
    actorId: string;
  },
) {
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new DomainError("SAME_WAREHOUSE", "Source and destination warehouses must differ");
  }
  if (input.lines.length === 0) throw new DomainError("NO_LINES", "Add at least one product");
  const number = await nextDocumentNumber(tx, "stock_transfer");
  const [transfer] = await tx
    .insert(stockTransfers)
    .values({
      number,
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      notes: input.notes,
      createdBy: input.actorId,
    })
    .returning();
  await tx.insert(stockTransferLines).values(input.lines.map((l) => ({ transferId: transfer.id, ...l })));
  await audit(tx, {
    actorId: input.actorId,
    action: "transfer.create",
    entityType: "stock_transfer",
    entityId: transfer.id,
  });
  return transfer;
}

/** Dispatch: pick batches FEFO at the source and take them out of its stock. */
export async function dispatchTransfer(tx: Tx, transferId: string, actorId: string, today: string) {
  const transfer = await lockTransfer(tx, transferId);
  if (transfer.status !== "draft") throw new InvalidTransitionError("transfer", transfer.status, "dispatch");

  const lines = await tx
    .select()
    .from(stockTransferLines)
    .where(eq(stockTransferLines.transferId, transferId));
  await tx.delete(stockTransferLines).where(eq(stockTransferLines.transferId, transferId));

  for (const line of lines) {
    const available = await lockAvailableBatches(tx, line.productId, transfer.fromWarehouseId);
    const result = allocateFefo(available, line.qty, { today });
    if (!result.ok)
      throw new InsufficientStockError(`Not enough stock to transfer: short by ${result.shortBy}`);
    for (const a of result.allocations) {
      // Replace the planned line with batch-specific lines, so we know exactly what's on the truck.
      await tx
        .insert(stockTransferLines)
        .values({ transferId, productId: line.productId, batchId: a.batchId, qty: a.qty });
      await moveStock(tx, {
        productId: line.productId,
        warehouseId: transfer.fromWarehouseId,
        batchId: a.batchId,
        qty: -a.qty,
        type: "transfer_out",
        refType: "stock_transfer",
        refId: transferId,
        actorId,
      });
    }
  }
  await tx
    .update(stockTransfers)
    .set({ status: "in_transit", dispatchedAt: new Date() })
    .where(eq(stockTransfers.id, transferId));
  await audit(tx, {
    actorId,
    action: "transfer.dispatch",
    entityType: "stock_transfer",
    entityId: transferId,
  });
}

export async function receiveTransfer(tx: Tx, transferId: string, actorId: string) {
  const transfer = await lockTransfer(tx, transferId);
  if (transfer.status !== "in_transit")
    throw new InvalidTransitionError("transfer", transfer.status, "receive");
  const lines = await tx
    .select()
    .from(stockTransferLines)
    .where(eq(stockTransferLines.transferId, transferId));
  for (const line of lines) {
    await moveStock(tx, {
      productId: line.productId,
      warehouseId: transfer.toWarehouseId,
      batchId: line.batchId,
      qty: line.qty,
      type: "transfer_in",
      refType: "stock_transfer",
      refId: transferId,
      actorId,
    });
  }
  await tx
    .update(stockTransfers)
    .set({ status: "received", receivedAt: new Date() })
    .where(eq(stockTransfers.id, transferId));
  await audit(tx, {
    actorId,
    action: "transfer.receive",
    entityType: "stock_transfer",
    entityId: transferId,
  });
}

export async function cancelTransfer(tx: Tx, transferId: string, actorId: string) {
  const transfer = await lockTransfer(tx, transferId);
  if (transfer.status !== "draft") throw new InvalidTransitionError("transfer", transfer.status, "cancel");
  await tx.update(stockTransfers).set({ status: "cancelled" }).where(eq(stockTransfers.id, transferId));
  await audit(tx, { actorId, action: "transfer.cancel", entityType: "stock_transfer", entityId: transferId });
}

async function lockTransfer(tx: Tx, transferId: string) {
  const [t] = await tx.select().from(stockTransfers).where(eq(stockTransfers.id, transferId)).for("update");
  if (!t) throw new DomainError("NOT_FOUND", "Transfer not found");
  return t;
}
