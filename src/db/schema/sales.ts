import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, money, timestamps } from "./_helpers";
import { user } from "./auth";
import { companies } from "./company";
import { batches } from "./inventory";
import { customers, products, salesChannels, warehouses } from "./master";

/**
 * Sales order lifecycle; transitions are defined in src/modules/sales/state.ts.
 *
 *   draft -> confirmed -> packed -> shipped -> delivered
 *   draft, confirmed and packed orders may be cancelled
 *
 * Confirming reserves stock; shipping removes it from the warehouse.
 */
export const salesOrderStatusEnum = pgEnum("sales_order_status", [
  "draft",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
]);

export type ShipTo = {
  name: string;
  line1: string;
  city: string;
  stateCode: string;
  pincode: string;
  phone?: string;
};

export const salesOrders = pgTable(
  "sales_orders",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    number: text().notNull(),
    channelId: uuid()
      .notNull()
      .references(() => salesChannels.id),
    /** Order id assigned by the external channel. Unique per channel, which makes imports idempotent. */
    externalRef: text(),
    customerId: uuid().references(() => customers.id),
    warehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    status: salesOrderStatusEnum().notNull().default("draft"),
    orderDate: date({ mode: "string" }).notNull().defaultNow(),
    shipTo: jsonb().$type<ShipTo>(),
    /** State whose GST applies (place of supply). */
    placeOfSupply: text().notNull(),
    subtotal: money().notNull().default(0),
    taxTotal: money().notNull().default(0),
    grandTotal: money().notNull().default(0),
    notes: text(),
    createdBy: text().references(() => user.id),
    confirmedAt: timestamp({ withTimezone: true }),
    shippedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique().on(t.companyId, t.number),
    unique("sales_orders_channel_external_ref").on(t.channelId, t.externalRef),
    index().on(t.companyId, t.status, t.orderDate),
    index().on(t.customerId),
  ],
);

export const salesOrderLines = pgTable(
  "sales_order_lines",
  {
    id: id(),
    orderId: uuid()
      .notNull()
      .references(() => salesOrders.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    qty: integer().notNull(),
    unitPrice: money().notNull(),
    discountBps: integer().notNull().default(0),
    gstRateBps: integer().notNull(),
    lineSubtotal: money().notNull(),
    taxAmount: money().notNull(),
    lineTotal: money().notNull(),
  },
  (t) => [
    check("so_line_qty_positive", sql`${t.qty} > 0`),
    check("so_line_discount_valid", sql`${t.discountBps} between 0 and 10000`),
  ],
);

/** Batches reserved for each order line by FEFO allocation. */
export const salesOrderAllocations = pgTable(
  "sales_order_allocations",
  {
    id: id(),
    orderLineId: uuid()
      .notNull()
      .references(() => salesOrderLines.id, { onDelete: "cascade" }),
    warehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    batchId: uuid().references(() => batches.id),
    qty: integer().notNull(),
  },
  (t) => [check("so_alloc_qty_positive", sql`${t.qty} > 0`), index().on(t.orderLineId)],
);
