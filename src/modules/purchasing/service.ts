import { and, eq, inArray, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import {
  companies,
  goodsReceiptLines,
  goodsReceipts,
  products,
  purchaseOrderLines,
  purchaseOrders,
  suppliers,
  warehouses,
} from "@/db/schema";
import { DomainError, ForbiddenError, InvalidTransitionError, PG, pgErrorCode } from "@/lib/errors";
import type { UserActor } from "@/modules/core/actor";
import { audit } from "@/modules/core/audit";
import { nextDocumentNumber } from "@/modules/core/numbering";
import { getOrCreateBatch, moveStock } from "@/modules/inventory/service";
import { calculateDocument } from "@/modules/tax/gst";
import { canPo, statusAfterReceipt, statusAfterSubmit, type PoAction, type PoStatus } from "./state";

/**
 * Purchasing service: from purchase order to goods in stock.
 *
 *  - Orders at or above the approval limit require approval by someone other than their creator.
 *  - Stock increases when goods are received, by the quantity counted.
 */
export type CreatePoInput = {
  supplierId: string;
  warehouseId: string;
  expectedDate?: string | null;
  notes?: string | null;
  lines: { productId: string; qty: number; unitCost?: number }[];
  actor: UserActor;
};

export async function createPurchaseOrder(tx: Tx, input: CreatePoInput) {
  if (input.lines.length === 0) throw new DomainError("NO_LINES", "Add at least one product");
  const { companyId } = input.actor;
  const [supplier] = await tx
    .select()
    .from(suppliers)
    .where(and(eq(suppliers.id, input.supplierId), eq(suppliers.companyId, companyId)));
  if (!supplier?.isActive) throw new DomainError("INVALID_SUPPLIER", "Unknown or inactive supplier");
  const [warehouse] = await tx
    .select()
    .from(warehouses)
    .where(and(eq(warehouses.id, input.warehouseId), eq(warehouses.companyId, companyId)));
  if (!warehouse?.isActive) throw new DomainError("INVALID_WAREHOUSE", "Unknown or inactive warehouse");

  const productRows = await tx
    .select()
    .from(products)
    .where(
      and(
        inArray(products.id, [...new Set(input.lines.map((l) => l.productId))]),
        eq(products.companyId, companyId),
      ),
    );
  const byId = new Map(productRows.map((p) => [p.id, p]));
  const priced = input.lines.map((l) => {
    const p = byId.get(l.productId);
    if (!p) throw new DomainError("INVALID_PRODUCT", "Unknown product");
    return { ...l, unitCost: l.unitCost ?? p.costPrice, gstRateBps: p.gstRateBps };
  });

  const doc = calculateDocument(
    priced.map((l) => ({ qty: l.qty, unitPriceMinor: l.unitCost, gstRateBps: l.gstRateBps })),
    { intraState: supplier.stateCode === warehouse.stateCode },
  );

  const number = await nextDocumentNumber(tx, companyId, "purchase_order");
  const [po] = await tx
    .insert(purchaseOrders)
    .values({
      companyId,
      number,
      supplierId: supplier.id,
      warehouseId: warehouse.id,
      expectedDate: input.expectedDate ?? null,
      notes: input.notes ?? null,
      subtotal: doc.subtotal,
      taxTotal: doc.taxTotal,
      grandTotal: doc.grandTotal,
      createdBy: input.actor.id,
    })
    .returning();
  await tx.insert(purchaseOrderLines).values(
    priced.map((l, i) => ({
      poId: po.id,
      productId: l.productId,
      qtyOrdered: l.qty,
      unitCost: l.unitCost,
      gstRateBps: l.gstRateBps,
      lineSubtotal: doc.lines[i].lineSubtotal,
      taxAmount: doc.lines[i].taxAmount,
      lineTotal: doc.lines[i].lineTotal,
    })),
  );
  await audit(tx, input.actor, {
    action: "purchase_order.create",
    entityType: "purchase_order",
    entityId: po.id,
    data: { number },
  });
  return po;
}

async function lockPo(tx: Tx, poId: string, companyId: string) {
  const [po] = await tx
    .select()
    .from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, poId), eq(purchaseOrders.companyId, companyId)))
    .for("update");
  if (!po) throw new DomainError("NOT_FOUND", "Purchase order not found");
  return po;
}

function assertPo(status: PoStatus, action: PoAction) {
  if (!canPo(status, action))
    throw new InvalidTransitionError("purchase order", status.replace("_", " "), action);
}

export async function submitPurchaseOrder(tx: Tx, poId: string, actor: UserActor) {
  const po = await lockPo(tx, poId, actor.companyId);
  assertPo(po.status, "submit");
  const [company] = await tx
    .select({ approvalLimit: companies.approvalLimit })
    .from(companies)
    .where(eq(companies.id, po.companyId));
  const status = statusAfterSubmit(po.grandTotal, company.approvalLimit);
  await tx
    .update(purchaseOrders)
    .set(status === "approved" ? { status, approvedAt: new Date() } : { status })
    .where(eq(purchaseOrders.id, poId));
  await audit(tx, actor, {
    action: status === "approved" ? "purchase_order.auto_approve" : "purchase_order.submit",
    entityType: "purchase_order",
    entityId: poId,
  });
  return status;
}

/**
 * Approve a purchase order. Separation of duties is enforced here: the creator can never
 * approve their own order, whatever their role permits.
 */
export async function approvePurchaseOrder(tx: Tx, poId: string, approver: UserActor) {
  const po = await lockPo(tx, poId, approver.companyId);
  assertPo(po.status, "approve");
  if (po.createdBy === approver.id)
    throw new ForbiddenError("You cannot approve a purchase order you raised yourself");
  await tx
    .update(purchaseOrders)
    .set({ status: "approved", approvedBy: approver.id, approvedAt: new Date() })
    .where(eq(purchaseOrders.id, poId));
  await audit(tx, approver, {
    action: "purchase_order.approve",
    entityType: "purchase_order",
    entityId: poId,
  });
}

export async function rejectPurchaseOrder(tx: Tx, poId: string, actor: UserActor, reason: string) {
  const po = await lockPo(tx, poId, actor.companyId);
  assertPo(po.status, "reject");
  await tx.update(purchaseOrders).set({ status: "draft" }).where(eq(purchaseOrders.id, poId));
  await audit(tx, actor, {
    action: "purchase_order.reject",
    entityType: "purchase_order",
    entityId: poId,
    data: { reason },
  });
}

export async function cancelPurchaseOrder(tx: Tx, poId: string, actor: UserActor) {
  const po = await lockPo(tx, poId, actor.companyId);
  assertPo(po.status, "cancel");
  await tx.update(purchaseOrders).set({ status: "cancelled" }).where(eq(purchaseOrders.id, poId));
  await audit(tx, actor, { action: "purchase_order.cancel", entityType: "purchase_order", entityId: poId });
}

export type ReceiptLineInput = {
  poLineId: string;
  qty: number;
  batchNo: string;
  mfgDate?: string | null;
  expiryDate?: string | null;
};

/**
 * Post a goods receipt: record what arrived per batch and add it to stock. Partial
 * deliveries are supported; over-receipt is rejected by a CHECK constraint.
 */
export async function receiveGoods(
  tx: Tx,
  input: { poId: string; lines: ReceiptLineInput[]; notes?: string; actor: UserActor },
) {
  const po = await lockPo(tx, input.poId, input.actor.companyId);
  assertPo(po.status, "receive");
  const lines = input.lines.filter((l) => l.qty > 0);
  if (lines.length === 0)
    throw new DomainError("NO_LINES", "Enter a received quantity for at least one line");

  const poLines = await tx
    .select({
      line: purchaseOrderLines,
      shelfLifeDays: products.shelfLifeDays,
      isBatchTracked: products.isBatchTracked,
      sku: products.sku,
    })
    .from(purchaseOrderLines)
    .innerJoin(products, eq(products.id, purchaseOrderLines.productId))
    .where(eq(purchaseOrderLines.poId, po.id));
  const byId = new Map(poLines.map((l) => [l.line.id, l]));

  const number = await nextDocumentNumber(tx, input.actor.companyId, "goods_receipt");
  const [grn] = await tx
    .insert(goodsReceipts)
    .values({
      companyId: po.companyId,
      number,
      poId: po.id,
      warehouseId: po.warehouseId,
      receivedBy: input.actor.id,
      notes: input.notes,
    })
    .returning();

  for (const r of lines) {
    const pl = byId.get(r.poLineId);
    if (!pl) throw new DomainError("INVALID_LINE", "Line does not belong to this purchase order");
    if (pl.isBatchTracked && !r.batchNo.trim())
      throw new DomainError("BATCH_REQUIRED", `${pl.sku}: batch number is required`);
    if (pl.shelfLifeDays && !r.expiryDate)
      throw new DomainError("EXPIRY_REQUIRED", `${pl.sku}: expiry date is required`);

    const batchId = pl.isBatchTracked
      ? await getOrCreateBatch(tx, {
          productId: pl.line.productId,
          batchNo: r.batchNo.trim(),
          mfgDate: r.mfgDate,
          expiryDate: r.expiryDate,
        })
      : null;

    try {
      await tx
        .update(purchaseOrderLines)
        .set({ qtyReceived: sql`${purchaseOrderLines.qtyReceived} + ${r.qty}` })
        .where(eq(purchaseOrderLines.id, r.poLineId));
    } catch (err) {
      if (pgErrorCode(err) === PG.CHECK_VIOLATION) {
        throw new DomainError(
          "OVER_RECEIPT",
          `${pl.sku}: cannot receive more than ordered (${pl.line.qtyOrdered - pl.line.qtyReceived} outstanding)`,
        );
      }
      throw err;
    }
    await tx
      .insert(goodsReceiptLines)
      .values({ grnId: grn.id, poLineId: r.poLineId, productId: pl.line.productId, batchId, qty: r.qty });
    await moveStock(tx, {
      productId: pl.line.productId,
      warehouseId: po.warehouseId,
      batchId,
      qty: r.qty,
      type: "receipt",
      refType: "goods_receipt",
      refId: grn.id,
      actor: input.actor,
    });
  }

  const updated = await tx
    .select({ qtyOrdered: purchaseOrderLines.qtyOrdered, qtyReceived: purchaseOrderLines.qtyReceived })
    .from(purchaseOrderLines)
    .where(eq(purchaseOrderLines.poId, po.id));
  const status = statusAfterReceipt(updated);
  await tx.update(purchaseOrders).set({ status }).where(eq(purchaseOrders.id, po.id));
  await audit(tx, input.actor, {
    action: "purchase_order.receive",
    entityType: "purchase_order",
    entityId: po.id,
    data: { grn: number },
  });
  return { grn, status };
}
