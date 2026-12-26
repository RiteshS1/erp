import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, stockLevels, user, warehouses } from "@/db/schema";
import type { UserActor } from "@/modules/core/actor";

export async function getProduct(sku: string) {
  const [p] = await db.select().from(products).where(eq(products.sku, sku));
  return p;
}

export async function getWarehouse(code: string) {
  const [w] = await db.select().from(warehouses).where(eq(warehouses.code, code));
  return w;
}

export async function getActor(email: string): Promise<UserActor> {
  const [u] = await db
    .select({ id: user.id, companyId: user.companyId })
    .from(user)
    .where(eq(user.email, email));
  return u;
}

export async function stockOf(productId: string, warehouseId: string) {
  const rows = await db
    .select()
    .from(stockLevels)
    .where(and(eq(stockLevels.productId, productId), eq(stockLevels.warehouseId, warehouseId)));
  return {
    onHand: rows.reduce((a, r) => a + r.onHand, 0),
    reserved: rows.reduce((a, r) => a + r.reserved, 0),
    rows,
  };
}
