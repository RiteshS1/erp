import "server-only";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { batches, products, stockMovements, stockTransferLines, user, warehouses } from "@/db/schema";

/** READS for the inventory screens. Totals are added up by Postgres, not in JavaScript. */
export async function listWarehouses() {
  return db.select().from(warehouses).orderBy(asc(warehouses.code));
}

/** Stock on hand per product x warehouse, aggregated over batches, in SQL. */
export async function getStockOnHand(filters: { warehouseId?: string; q?: string; lowOnly?: boolean }) {
  const where: SQL[] = [];
  if (filters.warehouseId) where.push(sql`w.id = ${filters.warehouseId}`);
  if (filters.q) where.push(sql`(p.sku ilike ${`%${filters.q}%`} or p.name ilike ${`%${filters.q}%`})`);
  const rows = await db.execute<{
    product_id: string;
    sku: string;
    name: string;
    category: string;
    warehouse_id: string;
    warehouse: string;
    warehouse_type: string;
    on_hand: number;
    reserved: number;
    available: number;
    reorder_point: number;
    nearest_expiry: string | null;
    batch_count: number;
    value: string;
  }>(sql`
    select p.id as product_id, p.sku, p.name, p.category,
           w.id as warehouse_id, w.code as warehouse, w.type as warehouse_type,
           sum(sl.on_hand)::int as on_hand, sum(sl.reserved)::int as reserved,
           sum(sl.on_hand - sl.reserved)::int as available, p.reorder_point,
           min(b.expiry_date) filter (where sl.on_hand > 0)::text as nearest_expiry,
           count(*) filter (where sl.on_hand > 0)::int as batch_count,
           sum(sl.on_hand::bigint * p.cost_price) as value
    from stock_levels sl
    join products p on p.id = sl.product_id
    join warehouses w on w.id = sl.warehouse_id
    left join batches b on b.id = sl.batch_id
    ${where.length ? sql`where ${sql.join(where, sql` and `)}` : sql``}
    group by p.id, w.id
    ${filters.lowOnly ? sql`having sum(sl.on_hand - sl.reserved) < p.reorder_point and w.type in ('central_dc','regional_dc')` : sql``}
    order by p.sku, w.code
    limit 500
  `);
  return rows.map((r) => ({ ...r, value: Number(r.value) }));
}

export async function getBatchesForStock(productId: string, warehouseId: string) {
  return db.execute<{
    batch_id: string | null;
    batch_no: string | null;
    expiry_date: string | null;
    on_hand: number;
    reserved: number;
  }>(sql`
    select sl.batch_id, b.batch_no, b.expiry_date::text, sl.on_hand, sl.reserved
    from stock_levels sl left join batches b on b.id = sl.batch_id
    where sl.product_id = ${productId} and sl.warehouse_id = ${warehouseId}
    order by b.expiry_date nulls last
  `);
}

export async function listMovements(filters: {
  warehouseId?: string;
  type?: string;
  q?: string;
  page?: number;
}) {
  const pageSize = 50;
  const page = Math.max(1, filters.page ?? 1);
  const where: SQL[] = [];
  if (filters.warehouseId) where.push(eq(stockMovements.warehouseId, filters.warehouseId));
  if (filters.type) where.push(sql`${stockMovements.type} = ${filters.type}`);
  if (filters.q)
    where.push(or(ilike(products.sku, `%${filters.q}%`), ilike(products.name, `%${filters.q}%`))!);
  const rows = await db
    .select({
      id: stockMovements.id,
      at: stockMovements.createdAt,
      type: stockMovements.type,
      qty: stockMovements.qty,
      refType: stockMovements.refType,
      refId: stockMovements.refId,
      reason: stockMovements.reason,
      sku: products.sku,
      product: products.name,
      warehouse: warehouses.code,
      batchNo: batches.batchNo,
      actor: user.name,
      total: sql<number>`count(*) over ()`.mapWith(Number),
    })
    .from(stockMovements)
    .innerJoin(products, eq(products.id, stockMovements.productId))
    .innerJoin(warehouses, eq(warehouses.id, stockMovements.warehouseId))
    .leftJoin(batches, eq(batches.id, stockMovements.batchId))
    .leftJoin(user, eq(user.id, stockMovements.createdBy))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(stockMovements.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { rows, total: rows[0]?.total ?? 0, page, pageSize };
}

export async function listTransfers() {
  return db.execute<{
    id: string;
    number: string;
    status: string;
    from_wh: string;
    to_wh: string;
    lines: number;
    units: number;
    created_at: Date;
  }>(sql`
    select t.id, t.number, t.status, fw.code as from_wh, tw.code as to_wh,
           count(l.id)::int as lines, coalesce(sum(l.qty), 0)::int as units, t.created_at
    from stock_transfers t
    join warehouses fw on fw.id = t.from_warehouse_id
    join warehouses tw on tw.id = t.to_warehouse_id
    left join stock_transfer_lines l on l.transfer_id = t.id
    group by t.id, fw.code, tw.code
    order by t.created_at desc
    limit 200
  `);
}

export async function getTransfer(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [t] = await db.execute<{
    id: string;
    number: string;
    status: "draft" | "in_transit" | "received" | "cancelled";
    notes: string | null;
    from_wh: string;
    to_wh: string;
    created_at: Date;
    dispatched_at: Date | null;
    received_at: Date | null;
  }>(sql`
    select t.id, t.number, t.status, t.notes, fw.name as from_wh, tw.name as to_wh,
           t.created_at, t.dispatched_at, t.received_at
    from stock_transfers t
    join warehouses fw on fw.id = t.from_warehouse_id
    join warehouses tw on tw.id = t.to_warehouse_id
    where t.id = ${id}
  `);
  if (!t) return null;
  const lines = await db
    .select({
      id: stockTransferLines.id,
      qty: stockTransferLines.qty,
      sku: products.sku,
      name: products.name,
      batchNo: batches.batchNo,
      expiry: batches.expiryDate,
    })
    .from(stockTransferLines)
    .innerJoin(products, eq(products.id, stockTransferLines.productId))
    .leftJoin(batches, eq(batches.id, stockTransferLines.batchId))
    .where(eq(stockTransferLines.transferId, id))
    .orderBy(asc(products.sku));
  return { ...t, lines };
}

export async function getProductOptions() {
  return db
    .select({ id: products.id, sku: products.sku, name: products.name })
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(asc(products.sku));
}
