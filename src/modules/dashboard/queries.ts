import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Dashboard read models. These are REPORTING queries: aggregate SQL that runs in
 * the database instead of loading thousands of rows into JS. At 50k SKUs x 20
 * warehouses, "fetch everything and .reduce()" falls over; GROUP BY doesn't.
 */
export async function getDashboardKpis() {
  const [row] = await db.execute<
    Record<"stock_value" | "units" | "orders" | "revenue" | "previous", string>
  >(sql`
    select
      (select coalesce(sum(sl.on_hand::bigint * p.cost_price), 0) from stock_levels sl join products p on p.id = sl.product_id) as stock_value,
      (select coalesce(sum(on_hand), 0) from stock_levels) as units,
      (select count(*) from sales_orders where status <> 'cancelled' and order_date > current_date - 7) as orders,
      (select coalesce(sum(grand_total), 0) from sales_orders where status <> 'cancelled' and order_date > current_date - 7) as revenue,
      (select coalesce(sum(grand_total), 0) from sales_orders
         where status <> 'cancelled' and order_date > current_date - 14 and order_date <= current_date - 7) as previous
  `);
  return {
    stockValue: Number(row.stock_value),
    units: Number(row.units),
    orders7d: Number(row.orders),
    revenue7d: Number(row.revenue),
    revenuePrevious7d: Number(row.previous),
  };
}

/** How many documents sit at each hand-over point, i.e. are waiting for a person. */
export async function getWorkQueue() {
  const [row] = await db.execute<
    Record<
      | "to_confirm"
      | "to_pack"
      | "to_ship"
      | "to_approve"
      | "to_receive"
      | "part_received"
      | "in_transit"
      | "low_stock"
      | "expiring",
      string
    >
  >(sql`
    select
      (select count(*) from sales_orders where status = 'draft') as to_confirm,
      (select count(*) from sales_orders where status = 'confirmed') as to_pack,
      (select count(*) from sales_orders where status = 'packed') as to_ship,
      (select count(*) from purchase_orders where status = 'pending_approval') as to_approve,
      (select count(*) from purchase_orders where status = 'approved') as to_receive,
      (select count(*) from purchase_orders where status = 'partially_received') as part_received,
      (select count(*) from stock_transfers where status = 'in_transit') as in_transit,
      (select count(*) from (
         select 1 from stock_levels sl
         join products p on p.id = sl.product_id
         join warehouses w on w.id = sl.warehouse_id
         where w.type in ('central_dc', 'regional_dc')
         group by p.id, w.id, p.reorder_point
         having sum(sl.on_hand - sl.reserved) < p.reorder_point) low) as low_stock,
      (select coalesce(sum(sl.on_hand), 0) from stock_levels sl join batches b on b.id = sl.batch_id
         where b.expiry_date <= current_date + 30) as expiring
  `);
  return {
    toConfirm: Number(row.to_confirm),
    toPack: Number(row.to_pack),
    toShip: Number(row.to_ship),
    toApprove: Number(row.to_approve),
    toReceive: Number(row.to_receive),
    partReceived: Number(row.part_received),
    inTransit: Number(row.in_transit),
    lowStock: Number(row.low_stock),
    expiring: Number(row.expiring),
  };
}

/**
 * Revenue per day. generate_series produces every date first, so a day without
 * orders shows as zero instead of silently disappearing from the chart.
 */
export async function getDailySales(days = 30) {
  const rows = await db.execute<{ day: string; revenue: string; orders: string }>(sql`
    select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(o.grand_total), 0) as revenue, count(o.id) as orders
    from generate_series(current_date - ${days - 1}::int, current_date, interval '1 day') d
    left join sales_orders o on o.order_date = d::date and o.status <> 'cancelled'
    group by d
    order by d
  `);
  return rows.map((r) => ({ day: r.day, revenue: Number(r.revenue), orders: Number(r.orders) }));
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
