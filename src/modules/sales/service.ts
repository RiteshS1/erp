import { and, eq, inArray, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import {
  customers,
  products,
  salesChannels,
  salesOrderAllocations,
  salesOrderLines,
  salesOrders,
  stockLevels,
  warehouses,
  type ShipTo,
} from "@/db/schema";
import { DomainError, InvalidTransitionError, PG, pgConstraint, pgErrorCode } from "@/lib/errors";
import { audit } from "@/modules/core/audit";
import { nextDocumentNumber } from "@/modules/core/numbering";
import { moveStock, releaseReservation, reserveFefo } from "@/modules/inventory/service";
import { calculateDocument } from "@/modules/tax/gst";
import { canTransition, nextStatus, type SalesOrderAction, type SalesOrderStatus } from "./state";

/**
 * SALES RULES. Everything that may happen to a sales order happens in this file,
 * whether the request came from a person, the Amazon webhook or the demo seed.
 *
 * Three habits to notice:
 *  - Every function takes `tx`, an open transaction. The caller opens it, so creating
 *    and confirming can be one all-or-nothing unit.
 *  - The order row is locked (`lockOrder`) before its status is checked. Otherwise two
 *    people could both see "packed" and both ship it.
 *  - Failures the user can understand are thrown as DomainError; the throw undoes everything.
 */
export type CreateSalesOrderInput = {
  channelId: string;
  customerId?: string | null;
  warehouseId?: string | null; // defaults to the channel's warehouse
  shipTo?: ShipTo | null;
  externalRef?: string | null;
  notes?: string | null;
  lines: { productId: string; qty: number; unitPrice?: number; discountBps?: number }[];
  actorId: string | null;
};

/**
 * Minimum remaining shelf life we promise per channel type. A supermarket
 * buyer rejects stock with < 30 days left; a D2C shopper eats it this week.
 */
const MIN_DAYS_TO_EXPIRY = { b2b: 30, marketplace: 15, d2c: 7, pos: 0 } as const;

export async function createSalesOrder(tx: Tx, input: CreateSalesOrderInput) {
  if (input.lines.length === 0) throw new DomainError("NO_LINES", "Add at least one product");

  const [channel] = await tx.select().from(salesChannels).where(eq(salesChannels.id, input.channelId));
  if (!channel?.isActive) throw new DomainError("INVALID_CHANNEL", "Unknown or inactive sales channel");

  const warehouseId = input.warehouseId ?? channel.defaultWarehouseId;
  if (!warehouseId) throw new DomainError("NO_WAREHOUSE", "Choose a fulfilling warehouse");
  const [warehouse] = await tx.select().from(warehouses).where(eq(warehouses.id, warehouseId));
  if (!warehouse?.isActive) throw new DomainError("INVALID_WAREHOUSE", "Unknown or inactive warehouse");

  let customerState: string | undefined;
  if (input.customerId) {
    const [customer] = await tx.select().from(customers).where(eq(customers.id, input.customerId));
    if (!customer?.isActive) throw new DomainError("INVALID_CUSTOMER", "Unknown or inactive customer");
    customerState = customer.stateCode;
  }
  if (channel.type === "b2b" && !input.customerId) {
    throw new DomainError("CUSTOMER_REQUIRED", "B2B orders need a customer account");
  }

  // GST place of supply = where the goods are delivered.
  const placeOfSupply = input.shipTo?.stateCode ?? customerState ?? warehouse.stateCode;
  const intraState = placeOfSupply === warehouse.stateCode;

  const productIds = [...new Set(input.lines.map((l) => l.productId))];
  const productRows = await tx.select().from(products).where(inArray(products.id, productIds));
  const byId = new Map(productRows.map((p) => [p.id, p]));

  // PRICE SNAPSHOT: copy price and tax rate onto the order line. If the product
  // price changes next month, this order (and its invoice) must not change.
  const priced = input.lines.map((l) => {
    const p = byId.get(l.productId);
    if (!p?.isActive) throw new DomainError("INVALID_PRODUCT", "Unknown or inactive product");
    const unitPrice = l.unitPrice ?? p.sellingPrice;
    if (unitPrice > p.mrp)
      throw new DomainError("ABOVE_MRP", `${p.sku}: price cannot exceed MRP (legal metrology rule)`);
    return { ...l, unitPrice, gstRateBps: p.gstRateBps };
  });

  const doc = calculateDocument(
    priced.map((l) => ({
      qty: l.qty,
      unitPriceMinor: l.unitPrice,
      discountBps: l.discountBps,
      gstRateBps: l.gstRateBps,
    })),
    { intraState },
  );

  const number = await nextDocumentNumber(tx, "sales_order");
  let order: typeof salesOrders.$inferSelect;
  try {
    [order] = await tx
      .insert(salesOrders)
      .values({
        number,
        channelId: channel.id,
        externalRef: input.externalRef ?? null,
        customerId: input.customerId ?? null,
        warehouseId,
        shipTo: input.shipTo ?? null,
        placeOfSupply,
        subtotal: doc.subtotal,
        taxTotal: doc.taxTotal,
        grandTotal: doc.grandTotal,
        notes: input.notes ?? null,
        createdBy: input.actorId,
      })
      .returning();
  } catch (err) {
    if (
      pgErrorCode(err) === PG.UNIQUE_VIOLATION &&
      pgConstraint(err) === "sales_orders_channel_external_ref"
    ) {
      throw new DomainError("DUPLICATE_EXTERNAL_REF", "This channel order was already imported");
    }
    throw err;
  }

  await tx.insert(salesOrderLines).values(
    priced.map((l, i) => ({
      orderId: order.id,
      productId: l.productId,
      qty: l.qty,
      unitPrice: l.unitPrice,
      discountBps: l.discountBps ?? 0,
      gstRateBps: l.gstRateBps,
      lineSubtotal: doc.lines[i].lineSubtotal,
      taxAmount: doc.lines[i].taxAmount,
      lineTotal: doc.lines[i].lineTotal,
    })),
  );
  await audit(tx, {
    actorId: input.actorId,
    action: "sales_order.create",
    entityType: "sales_order",
    entityId: order.id,
    data: { number },
  });
  return order;
}

async function lockOrder(tx: Tx, orderId: string) {
  const [order] = await tx.select().from(salesOrders).where(eq(salesOrders.id, orderId)).for("update");
  if (!order) throw new DomainError("NOT_FOUND", "Sales order not found");
  return order;
}

function assertTransition(status: SalesOrderStatus, action: SalesOrderAction) {
  if (!canTransition(status, action)) throw new InvalidTransitionError("sales order", status, action);
}

async function setStatus(
  tx: Tx,
  orderId: string,
  status: SalesOrderStatus,
  extra: Partial<typeof salesOrders.$inferInsert> = {},
) {
  await tx
    .update(salesOrders)
    .set({ status, ...extra })
    .where(eq(salesOrders.id, orderId));
}

/** Confirm = reserve stock FEFO for every line. All lines or nothing (one transaction). */
export async function confirmSalesOrder(tx: Tx, orderId: string, actorId: string | null, today: string) {
  const order = await lockOrder(tx, orderId);
  assertTransition(order.status, "confirm");
  const [channel] = await tx.select().from(salesChannels).where(eq(salesChannels.id, order.channelId));

  const lines = await tx
    .select({
      id: salesOrderLines.id,
      productId: salesOrderLines.productId,
      qty: salesOrderLines.qty,
      sku: products.sku,
    })
    .from(salesOrderLines)
    .innerJoin(products, eq(products.id, salesOrderLines.productId))
    .where(eq(salesOrderLines.orderId, orderId))
    .orderBy(salesOrderLines.productId); // consistent lock order across concurrent confirms

  for (const line of lines) {
    const allocations = await reserveFefo(tx, {
      productId: line.productId,
      warehouseId: order.warehouseId,
      qty: line.qty,
      today,
      minDaysToExpiry: MIN_DAYS_TO_EXPIRY[channel.type],
      label: line.sku,
    });
    await tx.insert(salesOrderAllocations).values(
      allocations.map((a) => ({
        orderLineId: line.id,
        warehouseId: order.warehouseId,
        batchId: a.batchId,
        qty: a.qty,
      })),
    );
  }
  await setStatus(tx, orderId, nextStatus(order.status, "confirm")!, { confirmedAt: new Date() });
  await audit(tx, { actorId, action: "sales_order.confirm", entityType: "sales_order", entityId: orderId });
}

export async function packSalesOrder(tx: Tx, orderId: string, actorId: string) {
  const order = await lockOrder(tx, orderId);
  assertTransition(order.status, "pack");
  await setStatus(tx, orderId, "packed");
  await audit(tx, { actorId, action: "sales_order.pack", entityType: "sales_order", entityId: orderId });
}

/** Ship = reserved stock physically leaves: release the reservation AND issue the stock. */
export async function shipSalesOrder(tx: Tx, orderId: string, actorId: string) {
  const order = await lockOrder(tx, orderId);
  assertTransition(order.status, "ship");
  for (const a of await allocationsFor(tx, orderId)) {
    await releaseReservation(tx, a.stockLevelId, a.qty);
    await moveStock(tx, {
      productId: a.productId,
      warehouseId: a.warehouseId,
      batchId: a.batchId,
      qty: -a.qty,
      type: "issue",
      refType: "sales_order",
      refId: orderId,
      actorId,
    });
  }
  await setStatus(tx, orderId, "shipped", { shippedAt: new Date() });
  await audit(tx, { actorId, action: "sales_order.ship", entityType: "sales_order", entityId: orderId });
}

export async function deliverSalesOrder(tx: Tx, orderId: string, actorId: string) {
  const order = await lockOrder(tx, orderId);
  assertTransition(order.status, "deliver");
  await setStatus(tx, orderId, "delivered");
  await audit(tx, { actorId, action: "sales_order.deliver", entityType: "sales_order", entityId: orderId });
}

export async function cancelSalesOrder(tx: Tx, orderId: string, actorId: string, reason: string) {
  const order = await lockOrder(tx, orderId);
  assertTransition(order.status, "cancel");
  if (order.status === "confirmed" || order.status === "packed") {
    for (const a of await allocationsFor(tx, orderId)) await releaseReservation(tx, a.stockLevelId, a.qty);
  }
  await setStatus(tx, orderId, "cancelled");
  await audit(tx, {
    actorId,
    action: "sales_order.cancel",
    entityType: "sales_order",
    entityId: orderId,
    data: { reason },
  });
}

async function allocationsFor(tx: Tx, orderId: string) {
  return tx
    .select({
      qty: salesOrderAllocations.qty,
      batchId: salesOrderAllocations.batchId,
      warehouseId: salesOrderAllocations.warehouseId,
      productId: salesOrderLines.productId,
      stockLevelId: stockLevels.id,
    })
    .from(salesOrderAllocations)
    .innerJoin(salesOrderLines, eq(salesOrderLines.id, salesOrderAllocations.orderLineId))
    .innerJoin(
      stockLevels,
      and(
        eq(stockLevels.productId, salesOrderLines.productId),
        eq(stockLevels.warehouseId, salesOrderAllocations.warehouseId),
        // IS NOT DISTINCT FROM treats NULL = NULL as true (non-batch-tracked items)
        sql`${stockLevels.batchId} is not distinct from ${salesOrderAllocations.batchId}`,
      ),
    )
    .where(eq(salesOrderLines.orderId, orderId));
}
