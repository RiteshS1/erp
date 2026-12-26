import { sql } from "drizzle-orm";
import {
  bigserial,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_helpers";
import { user } from "./auth";
import { companies } from "./company";
import { products, warehouses } from "./master";

/** A batch (lot) of a product with its own manufacturing and expiry dates. */
export const batches = pgTable(
  "batches",
  {
    id: id(),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    batchNo: text().notNull(),
    mfgDate: date({ mode: "string" }),
    expiryDate: date({ mode: "string" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.productId, t.batchNo)],
);

/**
 * Current stock per product, warehouse and batch.
 *
 * A materialised balance of the movement ledger, updated in the same transaction as each
 * movement. CHECK constraints guarantee that stock never goes negative and that no more is
 * reserved than exists, regardless of application logic. The unique constraint uses NULLS
 * NOT DISTINCT so that products without batches still resolve to a single row.
 */
export const stockLevels = pgTable(
  "stock_levels",
  {
    id: id(),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    warehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    batchId: uuid().references(() => batches.id),
    onHand: integer().notNull().default(0),
    reserved: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    unique("stock_levels_product_wh_batch").on(t.productId, t.warehouseId, t.batchId).nullsNotDistinct(),
    check("stock_on_hand_non_negative", sql`${t.onHand} >= 0`),
    check("stock_reserved_valid", sql`${t.reserved} >= 0 and ${t.reserved} <= ${t.onHand}`),
    index().on(t.warehouseId, t.productId),
  ],
);

export const movementTypeEnum = pgEnum("movement_type", [
  "receipt",
  "issue",
  "transfer_out",
  "transfer_in",
  "adjustment",
  "return",
]);

/**
 * Append-only stock ledger. Rows are never updated or deleted; corrections are recorded as
 * new movements, so any balance can be reconstructed and explained.
 *
 *   receipt      goods received from a supplier
 *   issue        goods shipped to a customer
 *   transfer_*   movement between warehouses
 *   adjustment   cycle count, damage or expiry write-off
 *   return       goods returned by a customer
 */
export const stockMovements = pgTable(
  "stock_movements",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    warehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    batchId: uuid().references(() => batches.id),
    type: movementTypeEnum().notNull(),
    /** Signed quantity: positive for inbound, negative for outbound. */
    qty: integer().notNull(),
    /** Source document, e.g. ("sales_order", "<uuid>"). */
    refType: text(),
    refId: text(),
    reason: text(),
    createdBy: text().references(() => user.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("movement_qty_non_zero", sql`${t.qty} <> 0`),
    index().on(t.productId, t.warehouseId, t.createdAt),
    index().on(t.refType, t.refId),
  ],
);

export const transferStatusEnum = pgEnum("transfer_status", ["draft", "in_transit", "received", "cancelled"]);

/** Stock transfers between warehouses. */
export const stockTransfers = pgTable(
  "stock_transfers",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    number: text().notNull(),
    fromWarehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    toWarehouseId: uuid()
      .notNull()
      .references(() => warehouses.id),
    status: transferStatusEnum().notNull().default("draft"),
    notes: text(),
    createdBy: text().references(() => user.id),
    dispatchedAt: timestamp({ withTimezone: true }),
    receivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique().on(t.companyId, t.number),
    check("transfer_different_warehouses", sql`${t.fromWarehouseId} <> ${t.toWarehouseId}`),
  ],
);

export const stockTransferLines = pgTable(
  "stock_transfer_lines",
  {
    id: id(),
    transferId: uuid()
      .notNull()
      .references(() => stockTransfers.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    batchId: uuid().references(() => batches.id),
    qty: integer().notNull(),
  },
  (t) => [check("transfer_line_qty_positive", sql`${t.qty} > 0`)],
);
