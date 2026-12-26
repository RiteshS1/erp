/**
 * THE DATA MODEL. These files are the single source of truth for the database:
 * the SQL migrations and the TypeScript types are both generated from them.
 *
 *   auth        who can sign in
 *   core        document numbers and the audit log
 *   master      things that rarely change: products, warehouses, customers, suppliers, channels
 *   inventory   batches, current stock, and the ledger of every movement
 *   sales       orders, their lines, and which batches were reserved for them
 *   purchasing  purchase orders and goods receipts
 *
 * After changing one: pnpm db:generate, read the SQL, pnpm db:migrate, commit both.
 */
export * from "./auth";
export * from "./core";
export * from "./master";
export * from "./inventory";
export * from "./sales";
export * from "./purchasing";
