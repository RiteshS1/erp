import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  batches,
  customers,
  products,
  salesChannels,
  salesOrderAllocations,
  salesOrderLines,
  salesOrders,
  user,
  warehouses,
} from "@/db/schema";
import { containsPattern } from "@/lib/like";
import type { Paging } from "@/lib/paging";
import type { SalesOrderStatus } from "./state";

/** Read models for the sales screens. Writes live in service.ts. */
export async function listSalesOrders(
  companyId: string,
  filters: {
    status?: SalesOrderStatus;
    channel?: string;
    q?: string;
  } & Paging,
) {
  const { page, pageSize } = filters;
  const where: SQL[] = [eq(salesOrders.companyId, companyId)];
  if (filters.status) where.push(eq(salesOrders.status, filters.status));
  if (filters.channel) where.push(eq(salesChannels.code, filters.channel));
  if (filters.q?.trim()) {
    const like = containsPattern(filters.q);
    where.push(
      or(ilike(salesOrders.number, like), ilike(salesOrders.externalRef, like), ilike(customers.name, like))!,
    );
  }

  const rows = await db
    .select({
      id: salesOrders.id,
      number: salesOrders.number,
      status: salesOrders.status,
      orderDate: salesOrders.orderDate,
      grandTotal: salesOrders.grandTotal,
      externalRef: salesOrders.externalRef,
      channel: salesChannels.code,
      customer: sql<string>`coalesce(${customers.name}, ${salesOrders.shipTo}->>'name')`,
      warehouse: warehouses.code,
      total: sql<number>`count(*) over ()`.mapWith(Number),
    })
    .from(salesOrders)
    .innerJoin(salesChannels, eq(salesChannels.id, salesOrders.channelId))
    .innerJoin(warehouses, eq(warehouses.id, salesOrders.warehouseId))
    .leftJoin(customers, eq(customers.id, salesOrders.customerId))
    .where(and(...where))
    .orderBy(desc(salesOrders.createdAt), desc(salesOrders.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  /* A page past the end, for example after a filter changed, shows the first one. */
  if (!rows.length && page > 1) return listSalesOrders(companyId, { ...filters, page: 1 });
  return { rows, total: rows[0]?.total ?? 0, page, pageSize };
}

/** Number of orders in each status. */
export async function countSalesOrdersByStatus(companyId: string) {
  const rows = await db
    .select({ status: salesOrders.status, n: count() })
    .from(salesOrders)
    .where(eq(salesOrders.companyId, companyId))
    .groupBy(salesOrders.status);
  return new Map(rows.map((r) => [r.status, r.n]));
}

export async function getSalesOrder(companyId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [order] = await db
    .select({
      order: salesOrders,
      channelName: salesChannels.name,
      channelType: salesChannels.type,
      customerName: customers.name,
      customerGstin: customers.gstin,
      warehouseName: warehouses.name,
      warehouseState: warehouses.stateCode,
    })
    .from(salesOrders)
    .innerJoin(salesChannels, eq(salesChannels.id, salesOrders.channelId))
    .innerJoin(warehouses, eq(warehouses.id, salesOrders.warehouseId))
    .leftJoin(customers, eq(customers.id, salesOrders.customerId))
    .where(and(eq(salesOrders.id, id), eq(salesOrders.companyId, companyId)));
  if (!order) return null;

  const lines = await db
    .select({ line: salesOrderLines, sku: products.sku, name: products.name, hsn: products.hsnCode })
    .from(salesOrderLines)
    .innerJoin(products, eq(products.id, salesOrderLines.productId))
    .where(eq(salesOrderLines.orderId, id))
    .orderBy(asc(products.sku));

  const allocations = await db
    .select({
      orderLineId: salesOrderAllocations.orderLineId,
      qty: salesOrderAllocations.qty,
      batchNo: batches.batchNo,
      expiryDate: batches.expiryDate,
    })
    .from(salesOrderAllocations)
    .innerJoin(salesOrderLines, eq(salesOrderLines.id, salesOrderAllocations.orderLineId))
    .leftJoin(batches, eq(batches.id, salesOrderAllocations.batchId))
    .where(eq(salesOrderLines.orderId, id));

  const history = await db
    .select({ action: auditLogs.action, at: auditLogs.createdAt, actor: user.name, data: auditLogs.data })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .where(and(eq(auditLogs.entityType, "sales_order"), eq(auditLogs.entityId, id)))
    .orderBy(asc(auditLogs.createdAt));

  return { ...order, lines, allocations, history };
}

export async function getSalesFormOptions(companyId: string) {
  const [channels, customerRows, warehouseRows, productRows] = await Promise.all([
    db
      .select({
        id: salesChannels.id,
        code: salesChannels.code,
        name: salesChannels.name,
        type: salesChannels.type,
        defaultWarehouseId: salesChannels.defaultWarehouseId,
      })
      .from(salesChannels)
      .where(and(eq(salesChannels.companyId, companyId), eq(salesChannels.isActive, true)))
      .orderBy(asc(salesChannels.code)),
    db
      .select({ id: customers.id, name: customers.name, code: customers.code, type: customers.type })
      .from(customers)
      .where(and(eq(customers.companyId, companyId), eq(customers.isActive, true)))
      .orderBy(asc(customers.name)),
    db
      .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
      .from(warehouses)
      .where(and(eq(warehouses.companyId, companyId), eq(warehouses.isActive, true)))
      .orderBy(asc(warehouses.code)),
    db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        sellingPrice: products.sellingPrice,
        gstRateBps: products.gstRateBps,
      })
      .from(products)
      .where(and(eq(products.companyId, companyId), eq(products.isActive, true)))
      .orderBy(asc(products.sku)),
  ]);
  return { channels, customers: customerRows, warehouses: warehouseRows, products: productRows };
}
