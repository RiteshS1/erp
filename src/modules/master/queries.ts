import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, customers, products, salesChannels, suppliers, user, warehouses } from "@/db/schema";

export const listProducts = () => db.select().from(products).orderBy(asc(products.sku));
export const listCustomers = () => db.select().from(customers).orderBy(asc(customers.name));
export const listSuppliers = () => db.select().from(suppliers).orderBy(asc(suppliers.name));

export async function listWarehousesWithStock() {
  return db.execute<{
    id: string;
    code: string;
    name: string;
    type: string;
    city: string;
    state_code: string;
    units: number;
    skus: number;
  }>(sql`
    select w.id, w.code, w.name, w.type, w.city, w.state_code,
           coalesce(sum(sl.on_hand), 0)::int as units,
           count(distinct sl.product_id) filter (where sl.on_hand > 0)::int as skus
    from warehouses w left join stock_levels sl on sl.warehouse_id = w.id
    group by w.id order by w.code
  `);
}

export async function listChannels() {
  return db
    .select({
      id: salesChannels.id,
      code: salesChannels.code,
      name: salesChannels.name,
      type: salesChannels.type,
      warehouse: warehouses.code,
      hasApi: sql<boolean>`${salesChannels.apiKeyHash} is not null`,
      isActive: salesChannels.isActive,
    })
    .from(salesChannels)
    .leftJoin(warehouses, eq(warehouses.id, salesChannels.defaultWarehouseId))
    .orderBy(asc(salesChannels.code));
}

export async function listAuditLog(limit = 200) {
  return db
    .select({
      id: auditLogs.id,
      at: auditLogs.createdAt,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      data: auditLogs.data,
      actor: user.name,
      role: user.role,
    })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.id))
    .limit(limit);
}
