import type { customers, products, suppliers } from "@/db/schema";

type Seed<T, K extends keyof T> = Omit<T, K | "id" | "companyId" | "createdAt" | "updatedAt">;

export type ProductSeed = Seed<typeof products.$inferInsert, "barcode">;
export type SupplierSeed = Seed<typeof suppliers.$inferInsert, never>;
export type CustomerSeed = Seed<typeof customers.$inferInsert, never>;

/** Starting data of an industry template. Amounts are in paise. */
export type IndustryPack = {
  /** Lower bound for opening stock, so slow-moving products still have a sensible quantity. */
  minimumStock: number;
  products: ProductSeed[];
  suppliers: SupplierSeed[];
  customers: CustomerSeed[];
  /** Purchase orders raised for the demo: the first exceeds the approval limit, the rest do not. */
  openPurchases: { supplier: string; warehouse: string; lines: { sku: string; qty: number }[] }[];
};
