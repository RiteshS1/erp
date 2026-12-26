import { boolean, check, integer, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "./company";
import { id, money, timestamps } from "./_helpers";

/**
 * Master data: slow-changing reference records that every transaction points to.
 *
 * Warehouse types:
 *   central_dc    receives from suppliers and feeds other locations
 *   regional_dc   serves distributors in a zone
 *   dark_store    urban fulfilment point for direct-to-consumer orders
 *   retail_store  company-owned outlet
 */

export const warehouseTypeEnum = pgEnum("warehouse_type", [
  "central_dc",
  "regional_dc",
  "dark_store",
  "retail_store",
]);

export const warehouses = pgTable(
  "warehouses",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    code: text().notNull(),
    name: text().notNull(),
    type: warehouseTypeEnum().notNull(),
    city: text().notNull(),
    /** GST state code. Same state as the customer means CGST + SGST, otherwise IGST. */
    stateCode: text().notNull(),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [unique().on(t.companyId, t.code)],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    sku: text().notNull(),
    name: text().notNull(),
    brand: text().notNull(),
    category: text().notNull(),
    /** EAN-13 barcode. */
    barcode: text(),
    /** HSN code, required on GST invoices. */
    hsnCode: text().notNull(),
    /** GST rate in basis points (1800 = 18%). */
    gstRateBps: integer().notNull(),
    /** Base unit of measure is always one each; cases are a multiple of it. */
    unitsPerCase: integer().notNull().default(1),
    mrp: money().notNull() /* maximum retail price */,
    sellingPrice: money().notNull(),
    costPrice: money().notNull(),
    /** Batch tracking enables expiry-based picking and recalls. */
    isBatchTracked: boolean().notNull().default(true),
    shelfLifeDays: integer(),
    reorderPoint: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    unique().on(t.companyId, t.sku),
    unique().on(t.companyId, t.barcode),
    check("products_gst_rate_valid", sql`${t.gstRateBps} in (0, 500, 1200, 1800, 2800)`),
    check(
      "products_prices_non_negative",
      sql`${t.mrp} >= 0 and ${t.sellingPrice} >= 0 and ${t.costPrice} >= 0`,
    ),
    check("products_selling_le_mrp", sql`${t.sellingPrice} <= ${t.mrp}`),
  ],
);

export const suppliers = pgTable(
  "suppliers",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    code: text().notNull(),
    name: text().notNull(),
    gstin: text(),
    stateCode: text().notNull(),
    email: text(),
    phone: text(),
    paymentTermsDays: integer().notNull().default(30),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [unique().on(t.companyId, t.code)],
);

export const customerTypeEnum = pgEnum("customer_type", [
  "distributor",
  "modern_trade",
  "retailer",
  "consumer",
]);

export const customers = pgTable(
  "customers",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    code: text().notNull(),
    name: text().notNull(),
    type: customerTypeEnum().notNull(),
    gstin: text(),
    stateCode: text().notNull(),
    email: text(),
    phone: text(),
    /** Credit limit in minor units. Informational; not enforced at order entry. */
    creditLimit: money().notNull().default(0),
    paymentTermsDays: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [unique().on(t.companyId, t.code)],
);

export const channelTypeEnum = pgEnum("channel_type", ["b2b", "d2c", "marketplace", "pos"]);

/**
 * Origin of a sales order: distributor, own website, marketplace or own store. All
 * channels draw on the same stock.
 */
export const salesChannels = pgTable(
  "sales_channels",
  {
    id: id(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    code: text().notNull(),
    name: text().notNull(),
    type: channelTypeEnum().notNull(),
    defaultWarehouseId: uuid().references(() => warehouses.id),
    /** SHA-256 hash of the API key, for channels that push orders to the system. */
    apiKeyHash: text().unique(),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [unique().on(t.companyId, t.code)],
);
