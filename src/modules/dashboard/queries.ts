import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Dashboard read models. These are REPORTING queries: aggregate SQL that runs in
 * the database instead of loading thousands of rows into JS. At 50k SKUs x 20
 * warehouses, "fetch everything and .reduce()" falls over; GROUP BY doesn't.
 */
export async function getDashboardKpis() {
  const [row] = await db.execute<{
    stock_value: string;
    units_on_hand: string;
    open_orders: string;
    orders_7d: string;
    revenue_7d: string;
    pending_approvals: string;
    near_expiry_units: string;
  }>(sql`
    select
      (select coalesce(sum(sl.on_hand::bigint * p.cost_price), 0) from stock_levels sl join products p on p.id = sl.product_id) as stock_value,
      (select coalesce(sum(on_hand), 0) from stock_levels) as units_on_hand,
      (select count(*) from sales_orders where status in ('confirmed','packed')) as open_orders,
      (select count(*) from sales_orders where status <> 'cancelled' and order_date >= current_date - 6) as orders_7d,
      (select coalesce(sum(grand_total), 0) from sales_orders where status <> 'cancelled' and order_date >= current_date - 6) as revenue_7d,
      (select count(*) from purchase_orders where status = 'pending_approval') as pending_approvals,
      (select coalesce(sum(sl.on_hand), 0) from stock_levels sl join batches b on b.id = sl.batch_id
         where b.expiry_date is not null and b.expiry_date <= current_date + 30) as near_expiry_units
  `);
  return {
    stockValue: Number(row.stock_value),
    unitsOnHand: Number(row.units_on_hand),
    openOrders: Number(row.open_orders),
    orders7d: Number(row.orders_7d),
    revenue7d: Number(row.revenue_7d),
    pendingApprovals: Number(row.pending_approvals),
    nearExpiryUnits: Number(row.near_expiry_units),
  };
}

export async function getLowStock(limit = 8) {
  const rows = await db.execute<{
    product_id: string;
    sku: string;
    name: string;
    warehouse: string;
    available: number;
    reorder_point: number;
  }>(sql`
    select p.id as product_id, p.sku, p.name, w.name as warehouse,
           sum(sl.on_hand - sl.reserved)::int as available, p.reorder_point
    from stock_levels sl
    join products p on p.id = sl.product_id
    join warehouses w on w.id = sl.warehouse_id
    where w.type in ('central_dc', 'regional_dc')
    group by p.id, p.sku, p.name, w.name, p.reorder_point
    having sum(sl.on_hand - sl.reserved) < p.reorder_point
    order by sum(sl.on_hand - sl.reserved)::float / nullif(p.reorder_point, 0) asc
    limit ${limit}
  `);
  return [...rows];
}

export async function getSalesByChannel() {
  const rows = await db.execute<{ code: string; name: string; orders: string; revenue: string }>(sql`
    select c.code, c.name, count(o.id) as orders, coalesce(sum(o.grand_total), 0) as revenue
    from sales_channels c
    left join sales_orders o on o.channel_id = c.id and o.status <> 'cancelled' and o.order_date >= current_date - 29
    group by c.id, c.code, c.name
    order by revenue desc, c.code
  `);
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    orders: Number(r.orders),
    revenue: Number(r.revenue),
  }));
}
