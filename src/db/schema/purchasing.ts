import { sql } from "drizzle-orm";
import { check, date, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { id, money, timestamps } from "./_helpers";
import { user } from "./auth";
import { batches } from "./inventory";
import { products, suppliers, warehouses } from "./master";

/**
 * Procure-to-pay:
 *   draft ─submit─▶ pending_approval ─approve─▶ approved ─receive─▶ partially_received ─▶ received
 * POs under the approval threshold skip straight to approved.
 */
export const purchaseOrderStatusEnum = pgEnum("purchase_order_status", [
  "draft",
  "pending_approval",
  "approved",
  "partially_received",
  "received",
  "cancelled",
]);

export const purchaseOrders = pgTable("purchase_orders", {
  id: id(),
  number: text().notNull().unique(),
  supplierId: uuid()
    .notNull()
    .references(() => suppliers.id),
  warehouseId: uuid()
    .notNull()
    .references(() => warehouses.id),
  status: purchaseOrderStatusEnum().notNull().default("draft"),
  expectedDate: date({ mode: "string" }),
  subtotal: money().notNull().default(0),
  taxTotal: money().notNull().default(0),
  grandTotal: money().notNull().default(0),
  notes: text(),
  createdBy: text().references(() => user.id),
  approvedBy: text().references(() => user.id),
  approvedAt: timestamp({ withTimezone: true }),
  ...timestamps,
});

export const purchaseOrderLines = pgTable(
  "purchase_order_lines",
  {
    id: id(),
    poId: uuid()
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    qtyOrdered: integer().notNull(),
    qtyReceived: integer().notNull().default(0),
    unitCost: money().notNull(),
    gstRateBps: integer().notNull(),
    lineSubtotal: money().notNull(),
    taxAmount: money().notNull(),
    lineTotal: money().notNull(),
  },
  (t) => [
    check("po_line_qty_positive", sql`${t.qtyOrdered} > 0`),
    // Over-receiving is blocked at the database level.
    check("po_line_received_valid", sql`${t.qtyReceived} >= 0 and ${t.qtyReceived} <= ${t.qtyOrdered}`),
  ],
);

/** Goods Receipt Note — the warehouse's record of what actually arrived. */
export const goodsReceipts = pgTable("goods_receipts", {
  id: id(),
  number: text().notNull().unique(),
  poId: uuid()
    .notNull()
    .references(() => purchaseOrders.id),
  warehouseId: uuid()
    .notNull()
    .references(() => warehouses.id),
  receivedBy: text().references(() => user.id),
  receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  notes: text(),
});

export const goodsReceiptLines = pgTable(
  "goods_receipt_lines",
  {
    id: id(),
    grnId: uuid()
      .notNull()
      .references(() => goodsReceipts.id, { onDelete: "cascade" }),
    poLineId: uuid()
      .notNull()
      .references(() => purchaseOrderLines.id),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    batchId: uuid().references(() => batches.id),
    qty: integer().notNull(),
  },
  (t) => [check("grn_line_qty_positive", sql`${t.qty} > 0`)],
);
