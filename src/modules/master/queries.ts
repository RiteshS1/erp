import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, customers, products, salesChannels, suppliers, user, warehouses } from "@/db/schema";
import { containsPattern } from "@/lib/like";
import type { Paging } from "@/lib/paging";

export const listProducts = (companyId: string) =>
  db.select().from(products).where(eq(products.companyId, companyId)).orderBy(asc(products.sku));
export const listCustomers = (companyId: string) =>
  db.select().from(customers).where(eq(customers.companyId, companyId)).orderBy(asc(customers.name));
export const listSuppliers = (companyId: string) =>
  db.select().from(suppliers).where(eq(suppliers.companyId, companyId)).orderBy(asc(suppliers.name));

export async function listWarehousesWithStock(companyId: string) {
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
    where w.company_id = ${companyId}
    group by w.id order by w.code
  `);
}

export async function listChannels(companyId: string) {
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
    .where(eq(salesChannels.companyId, companyId))
    .orderBy(asc(salesChannels.code));
}

export async function listAuditLog(companyId: string, filters: { q?: string; record?: string } & Paging) {
  const { page, pageSize, q, record } = filters;
  const rows = await db
    .select({
      id: auditLogs.id,
      at: auditLogs.createdAt,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      data: auditLogs.data,
      actor: user.name,
      role: user.role,
      total: sql<number>`count(*) over ()`.mapWith(Number),
    })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .where(
      and(
        eq(auditLogs.companyId, companyId),
        record ? eq(auditLogs.entityType, record) : undefined,
        q ? or(ilike(auditLogs.action, containsPattern(q)), ilike(user.name, containsPattern(q))) : undefined,
      ),
    )
    .orderBy(desc(auditLogs.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  if (!rows.length && page > 1) return listAuditLog(companyId, { ...filters, page: 1 });
  return { rows, total: rows[0]?.total ?? 0, page, pageSize };
}
