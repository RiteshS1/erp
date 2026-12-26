import { boolean, check, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { id, money, timestamps } from "./_helpers";

/**
 * MASTER DATA — the slow-changing "nouns" every transaction points at.
 * Bad master data (duplicate SKUs, wrong tax rates) poisons every report
 * downstream, which is why ERPs guard it with validation and permissions.
 */

export const warehouseTypeEnum = pgEnum("warehouse_type", [
  "central_dc", // central distribution centre — receives from suppliers
  "regional_dc", // regional depot — serves distributors in a zone
  "dark_store", // small urban fulfilment point for quick-commerce / D2C
  "retail_store", // own retail outlet (POS)
]);

export const warehouses = pgTable("warehouses", {
  id: id(),
  code: text().notNull().unique(),
  name: text().notNull(),
  type: warehouseTypeEnum().notNull(),
  city: text().notNull(),
  /** Indian state code. Same state as customer => CGST+SGST, else IGST. */
  stateCode: text().notNull(),
  isActive: boolean().notNull().default(true),
  ...timestamps,
});

export const products = pgTable(
  "products",
  {
    id: id(),
    sku: text().notNull().unique(),
    name: text().notNull(),
    brand: text().notNull(),
    category: text().notNull(),
    /** EAN-13 barcode, scanned at warehouses and POS. */
    barcode: text().unique(),
    /** HSN code — required on GST invoices. */
    hsnCode: text().notNull(),
    /** GST rate in basis points: 1800 = 18%. Integers avoid float rounding. */
    gstRateBps: integer().notNull(),
    /** Base unit is always "each"; FMCG ships in cases, e.g. 24 per case. */
    unitsPerCase: integer().notNull().default(1),
    mrp: money().notNull(), // maximum retail price (printed on pack)
    sellingPrice: money().notNull(), // default B2B price
    costPrice: money().notNull(),
    /** FMCG goods expire: batch tracking enables FEFO picking and recalls. */
    isBatchTracked: boolean().notNull().default(true),
    shelfLifeDays: integer(),
    reorderPoint: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("products_gst_rate_valid", sql`${t.gstRateBps} in (0, 500, 1200, 1800, 2800)`),
    check(
      "products_prices_non_negative",
      sql`${t.mrp} >= 0 and ${t.sellingPrice} >= 0 and ${t.costPrice} >= 0`,
    ),
    check("products_selling_le_mrp", sql`${t.sellingPrice} <= ${t.mrp}`),
  ],
);

export const suppliers = pgTable("suppliers", {
  id: id(),
  code: text().notNull().unique(),
  name: text().notNull(),
  gstin: text(),
  stateCode: text().notNull(),
  email: text(),
  phone: text(),
  paymentTermsDays: integer().notNull().default(30),
  isActive: boolean().notNull().default(true),
  ...timestamps,
});

export const customerTypeEnum = pgEnum("customer_type", [
  "distributor", // general trade: sells on to kirana stores
  "modern_trade", // supermarket chains
  "retailer",
  "consumer", // D2C / marketplace end customer
]);

export const customers = pgTable("customers", {
  id: id(),
  code: text().notNull().unique(),
  name: text().notNull(),
  type: customerTypeEnum().notNull(),
  gstin: text(),
  stateCode: text().notNull(),
  email: text(),
  phone: text(),
  /** Credit limit in minor units. Shown on screen, not enforced yet (see docs/roadmap.md). */
  creditLimit: money().notNull().default(0),
  paymentTermsDays: integer().notNull().default(0),
  isActive: boolean().notNull().default(true),
  ...timestamps,
});

export const channelTypeEnum = pgEnum("channel_type", ["b2b", "d2c", "marketplace", "pos"]);

/**
 * A sales channel is WHERE an order came from. One ERP, many channels:
 * distributor orders, our website, Amazon/Flipkart, our own stores.
 * All of them draw from the same stock — that's the whole point.
 */
export const salesChannels = pgTable("sales_channels", {
  id: id(),
  code: text().notNull().unique(),
  name: text().notNull(),
  type: channelTypeEnum().notNull(),
  defaultWarehouseId: uuid().references(() => warehouses.id),
  /** Hashed API key for channels that push orders to us (webhooks). */
  apiKeyHash: text(),
  isActive: boolean().notNull().default(true),
  ...timestamps,
});
