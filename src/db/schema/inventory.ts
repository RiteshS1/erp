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
import { products, warehouses } from "./master";

/** A batch (lot) of a product with its own expiry. */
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
 * CURRENT stock per (product, warehouse, batch).
 *
 * This is a cached balance of the movement ledger below, updated in the same
 * transaction as each movement. The CHECK constraints are the last line of
 * defence: even if application code has a bug, Postgres refuses to let stock
 * go negative or reserve more than physically exists.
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
    // NULLS NOT DISTINCT: non-batch products (batchId null) still get one row.
    unique("stock_levels_product_wh_batch").on(t.productId, t.warehouseId, t.batchId).nullsNotDistinct(),
    check("stock_on_hand_non_negative", sql`${t.onHand} >= 0`),
    check("stock_reserved_valid", sql`${t.reserved} >= 0 and ${t.reserved} <= ${t.onHand}`),
    index().on(t.warehouseId, t.productId),
  ],
);

export const movementTypeEnum = pgEnum("movement_type", [
  "receipt", // goods received from supplier (GRN)
  "issue", // goods shipped to customer
  "transfer_out",
  "transfer_in",
  "adjustment", // cycle count / damage / expiry write-off
  "return", // customer return
]);

/**
 * The stock LEDGER — append-only, never updated or deleted.
 * Like a bank statement: the balance is derived from it, and any balance can be
 * explained by replaying the movements. Corrections are new rows, not edits.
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
    /** Signed: +in, -out. */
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

/** Moving stock between warehouses, e.g. central DC -> regional depot. */
export const stockTransfers = pgTable(
  "stock_transfers",
  {
    id: id(),
    number: text().notNull().unique(),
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
  (t) => [check("transfer_different_warehouses", sql`${t.fromWarehouseId} <> ${t.toWarehouseId}`)],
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
