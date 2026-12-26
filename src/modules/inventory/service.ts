import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import type { DbOrTx, Tx } from "@/db";
import {
  batches,
  products,
  stockLevels,
  stockMovements,
  stockTransferLines,
  stockTransfers,
  warehouses,
} from "@/db/schema";
import { DomainError, InsufficientStockError, InvalidTransitionError, PG, pgErrorCode } from "@/lib/errors";
import type { Actor, UserActor } from "@/modules/core/actor";
import { audit } from "@/modules/core/audit";
import { nextDocumentNumber } from "@/modules/core/numbering";
import { allocateFefo, type Allocation } from "./fefo";

/**
 * Inventory service. The only module that writes to the stock tables.
 *
 * `on_hand` is the physical quantity, `reserved` the quantity promised to orders; the
 * difference is available to sell. Every physical change is posted to the ledger through
 * moveStock, and rows are locked before being read for allocation, so concurrent requests
 * cannot reserve the same units.
 */
type MovementType = (typeof stockMovements.$inferInsert)["type"];

export type MoveStockInput = {
  productId: string;
  warehouseId: string;
  batchId: string | null;
  qty: number;
  type: MovementType;
  refType?: string;
  refId?: string;
  reason?: string;
  actor: Actor;
};

/**
 * Post a physical stock movement. Writes the ledger entry and the balance together, in the
 * caller's transaction. `qty` is signed.
 *
 * Inbound movements upsert, because the balance row may not exist yet. Outbound movements
 * use a plain UPDATE: PostgreSQL evaluates CHECK constraints on the proposed insert row
 * before resolving ON CONFLICT, so an upsert with a negative quantity would always fail.
 */
export async function moveStock(tx: Tx, input: MoveStockInput) {
  if (!Number.isInteger(input.qty) || input.qty === 0)
    throw new DomainError("INVALID_QTY", "Quantity must be a non-zero integer");
  try {
    if (input.qty > 0) {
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
    createdBy: input.actor.id,
  });
}

/** Reject references to products or warehouses that do not belong to the company. */
async function assertOwned(tx: Tx, companyId: string, ids: { productIds: string[]; warehouseIds: string[] }) {
  const productIds = [...new Set(ids.productIds)];
  const warehouseIds = [...new Set(ids.warehouseIds)];
  const productCount = await tx.$count(
    products,
    and(inArray(products.id, productIds), eq(products.companyId, companyId)),
  );
  const warehouseCount = await tx.$count(
    warehouses,
    and(inArray(warehouses.id, warehouseIds), eq(warehouses.companyId, companyId)),
  );
  if (productCount !== productIds.length) throw new DomainError("INVALID_PRODUCT", "Unknown product");
  if (warehouseCount !== warehouseIds.length) throw new DomainError("INVALID_WAREHOUSE", "Unknown warehouse");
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
 * Lock and return the stock rows of a product in a warehouse. FOR UPDATE serialises
 * concurrent allocations of the same product; ordering by id gives every transaction the
 * same lock order and prevents deadlocks.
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

/** Reserve stock by FEFO. Reservation earmarks units; it does not move them. */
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

/** Resolve the balance row for a product, warehouse and batch. */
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

export async function adjustStock(
  tx: Tx,
  input: {
    productId: string;
    warehouseId: string;
    batchId: string | null;
    qty: number;
    reason: string;
    actor: UserActor;
  },
) {
  if (!input.reason.trim())
    throw new DomainError("REASON_REQUIRED", "A reason is required for stock adjustments");
  await assertOwned(tx, input.actor.companyId, {
    productIds: [input.productId],
    warehouseIds: [input.warehouseId],
  });
  if (input.batchId) {
    const [batch] = await tx.select().from(batches).where(eq(batches.id, input.batchId));
    if (batch?.productId !== input.productId)
      throw new DomainError("INVALID_BATCH", "This batch belongs to another product");
  }
  await moveStock(tx, { ...input, type: "adjustment" });
  await audit(tx, input.actor, {
    action: "inventory.adjust",
    entityType: "product",
    entityId: input.productId,
    data: { warehouseId: input.warehouseId, batchId: input.batchId, qty: input.qty, reason: input.reason },
  });
}

export async function createTransfer(
  tx: Tx,
  input: {
    fromWarehouseId: string;
    toWarehouseId: string;
    lines: { productId: string; qty: number }[];
    notes?: string;
    actor: UserActor;
  },
) {
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new DomainError("SAME_WAREHOUSE", "Source and destination warehouses must differ");
  }
  if (input.lines.length === 0) throw new DomainError("NO_LINES", "Add at least one product");
  await assertOwned(tx, input.actor.companyId, {
    productIds: input.lines.map((l) => l.productId),
    warehouseIds: [input.fromWarehouseId, input.toWarehouseId],
  });
  const number = await nextDocumentNumber(tx, input.actor.companyId, "stock_transfer");
  const [transfer] = await tx
    .insert(stockTransfers)
    .values({
      companyId: input.actor.companyId,
      number,
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      notes: input.notes,
      createdBy: input.actor.id,
    })
    .returning();
  await tx.insert(stockTransferLines).values(input.lines.map((l) => ({ transferId: transfer.id, ...l })));
  await audit(tx, input.actor, {
    action: "transfer.create",
    entityType: "stock_transfer",
    entityId: transfer.id,
  });
  return transfer;
}

/**
 * Dispatch a transfer: allocate batches by FEFO, replace the planned lines with
 * batch-specific ones, and remove the units from the source warehouse.
 */
export async function dispatchTransfer(tx: Tx, transferId: string, actor: UserActor, today: string) {
  const transfer = await lockTransfer(tx, transferId, actor.companyId);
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
        actor,
      });
    }
  }
  await tx
    .update(stockTransfers)
    .set({ status: "in_transit", dispatchedAt: new Date() })
    .where(eq(stockTransfers.id, transferId));
  await audit(tx, actor, {
    action: "transfer.dispatch",
    entityType: "stock_transfer",
    entityId: transferId,
  });
}

export async function receiveTransfer(tx: Tx, transferId: string, actor: UserActor) {
  const transfer = await lockTransfer(tx, transferId, actor.companyId);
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
      actor,
    });
  }
  await tx
    .update(stockTransfers)
    .set({ status: "received", receivedAt: new Date() })
    .where(eq(stockTransfers.id, transferId));
  await audit(tx, actor, {
    action: "transfer.receive",
    entityType: "stock_transfer",
    entityId: transferId,
  });
}

export async function cancelTransfer(tx: Tx, transferId: string, actor: UserActor) {
  const transfer = await lockTransfer(tx, transferId, actor.companyId);
  if (transfer.status !== "draft") throw new InvalidTransitionError("transfer", transfer.status, "cancel");
  await tx.update(stockTransfers).set({ status: "cancelled" }).where(eq(stockTransfers.id, transferId));
  await audit(tx, actor, { action: "transfer.cancel", entityType: "stock_transfer", entityId: transferId });
}

async function lockTransfer(tx: Tx, transferId: string, companyId: string) {
  const [t] = await tx
    .select()
    .from(stockTransfers)
    .where(and(eq(stockTransfers.id, transferId), eq(stockTransfers.companyId, companyId)))
    .for("update");
  if (!t) throw new DomainError("NOT_FOUND", "Transfer not found");
  return t;
}
