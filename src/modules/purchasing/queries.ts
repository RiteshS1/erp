import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  auditLogs,
  batches,
  goodsReceiptLines,
  goodsReceipts,
  products,
  purchaseOrderLines,
  purchaseOrders,
  suppliers,
  user,
  warehouses,
} from "@/db/schema";
import { containsPattern } from "@/lib/like";
import type { Paging } from "@/lib/paging";
import { suggestReorderQty } from "./state";

export async function listPurchaseOrders(
  companyId: string,
  filters: { status?: string; q?: string } & Paging,
) {
  const { page, pageSize, status, q } = filters;
  const rows = await db
    .select({
      id: purchaseOrders.id,
      number: purchaseOrders.number,
      status: purchaseOrders.status,
      supplier: suppliers.name,
      warehouse: warehouses.code,
      grandTotal: purchaseOrders.grandTotal,
      expectedDate: purchaseOrders.expectedDate,
      createdAt: purchaseOrders.createdAt,
      total: sql<number>`count(*) over ()`.mapWith(Number),
    })
    .from(purchaseOrders)
    .innerJoin(suppliers, eq(suppliers.id, purchaseOrders.supplierId))
    .innerJoin(warehouses, eq(warehouses.id, purchaseOrders.warehouseId))
    .where(
      and(
        eq(purchaseOrders.companyId, companyId),
        status ? sql`${purchaseOrders.status} = ${status}` : undefined,
        q
          ? or(ilike(purchaseOrders.number, containsPattern(q)), ilike(suppliers.name, containsPattern(q)))
          : undefined,
      ),
    )
    .orderBy(desc(purchaseOrders.createdAt), desc(purchaseOrders.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  if (!rows.length && page > 1) return listPurchaseOrders(companyId, { ...filters, page: 1 });
  return { rows, total: rows[0]?.total ?? 0, page, pageSize };
}

export async function countPurchaseOrdersByStatus(companyId: string) {
  const rows = await db
    .select({ status: purchaseOrders.status, n: count() })
    .from(purchaseOrders)
    .where(eq(purchaseOrders.companyId, companyId))
    .groupBy(purchaseOrders.status);
  return new Map<string, number>(rows.map((r) => [r.status, r.n]));
}

export async function getPurchaseOrder(companyId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const creator = alias(user, "creator");
  const approver = alias(user, "approver");
  const [row] = await db
    .select({
      po: purchaseOrders,
      supplier: suppliers.name,
      supplierState: suppliers.stateCode,
      supplierGstin: suppliers.gstin,
      warehouse: warehouses.name,
      warehouseState: warehouses.stateCode,
      createdByName: creator.name,
      approvedByName: approver.name,
    })
    .from(purchaseOrders)
    .innerJoin(suppliers, eq(suppliers.id, purchaseOrders.supplierId))
    .innerJoin(warehouses, eq(warehouses.id, purchaseOrders.warehouseId))
    .leftJoin(creator, eq(creator.id, purchaseOrders.createdBy))
    .leftJoin(approver, eq(approver.id, purchaseOrders.approvedBy))
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId)));
  if (!row) return null;

  const lines = await db
    .select({
      line: purchaseOrderLines,
      sku: products.sku,
      name: products.name,
      shelfLifeDays: products.shelfLifeDays,
      isBatchTracked: products.isBatchTracked,
    })
    .from(purchaseOrderLines)
    .innerJoin(products, eq(products.id, purchaseOrderLines.productId))
    .where(eq(purchaseOrderLines.poId, id))
    .orderBy(asc(products.sku));

  const receipts = await db
    .select({
      grnId: goodsReceipts.id,
      number: goodsReceipts.number,
      at: goodsReceipts.receivedAt,
      by: user.name,
      sku: products.sku,
      qty: goodsReceiptLines.qty,
      batchNo: batches.batchNo,
      expiry: batches.expiryDate,
    })
    .from(goodsReceipts)
    .innerJoin(goodsReceiptLines, eq(goodsReceiptLines.grnId, goodsReceipts.id))
    .innerJoin(products, eq(products.id, goodsReceiptLines.productId))
    .leftJoin(batches, eq(batches.id, goodsReceiptLines.batchId))
    .leftJoin(user, eq(user.id, goodsReceipts.receivedBy))
    .where(eq(goodsReceipts.poId, id))
    .orderBy(asc(goodsReceipts.receivedAt));

  const history = await db
    .select({ action: auditLogs.action, at: auditLogs.createdAt, actor: user.name, data: auditLogs.data })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .where(and(eq(auditLogs.entityType, "purchase_order"), eq(auditLogs.entityId, id)))
    .orderBy(asc(auditLogs.createdAt));

  return { ...row, lines, receipts, history };
}

export async function getPoFormOptions(companyId: string) {
  const [supplierRows, warehouseRows, productRows] = await Promise.all([
    db
      .select({ id: suppliers.id, code: suppliers.code, name: suppliers.name })
      .from(suppliers)
      .where(and(eq(suppliers.companyId, companyId), eq(suppliers.isActive, true)))
      .orderBy(asc(suppliers.name)),
    db
      .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
      .from(warehouses)
      .where(
        sql`${warehouses.companyId} = ${companyId} and ${warehouses.isActive} and ${warehouses.type} in ('central_dc', 'regional_dc')`,
      )
      .orderBy(asc(warehouses.code)),
    db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        costPrice: products.costPrice,
        unitsPerCase: products.unitsPerCase,
      })
      .from(products)
      .where(and(eq(products.companyId, companyId), eq(products.isActive, true)))
      .orderBy(asc(products.sku)),
  ]);
  return { suppliers: supplierRows, warehouses: warehouseRows, products: productRows };
}

/**
 * Replenishment suggestions for a warehouse: products below their reorder point, topped up in whole cases.
 */
export async function getReorderSuggestions(companyId: string, warehouseId: string) {
  const rows = await db.execute<{
    product_id: string;
    available: number;
    reorder_point: number;
    units_per_case: number;
  }>(sql`
    select p.id as product_id, coalesce(sum(sl.on_hand - sl.reserved), 0)::int as available, p.reorder_point, p.units_per_case
    from products p
    left join stock_levels sl on sl.product_id = p.id and sl.warehouse_id = ${warehouseId}
    where p.company_id = ${companyId} and p.is_active
    group by p.id
    having coalesce(sum(sl.on_hand - sl.reserved), 0) < p.reorder_point
  `);
  return rows
    .map((r) => ({
      productId: r.product_id,
      qty: suggestReorderQty(r.available, r.reorder_point, r.units_per_case),
    }))
    .filter((s) => s.qty > 0);
}
