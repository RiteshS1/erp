import { and, eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import {
  companies,
  products,
  purchaseOrders,
  salesChannels,
  salesOrders,
  stockTransfers,
  user,
  warehouses,
} from "@/db/schema";
import { DEMO_CHANNEL_API_KEY } from "@/db/seed-data";
import { INDUSTRY_IDS, INDUSTRIES } from "@/lib/industries";
import { demoApiKey } from "@/modules/company/credentials";
import { provisionCompany } from "@/modules/company/provision";
import { DEMO_HISTORY_DAYS } from "@/modules/company/service";
import type { UserActor } from "@/modules/core/actor";
import { adjustStock, createTransfer, dispatchTransfer } from "@/modules/inventory/service";
import { approvePurchaseOrder, createPurchaseOrder, submitPurchaseOrder } from "@/modules/purchasing/service";
import { authenticateChannel, ingestChannelOrder } from "@/modules/sales/ingest";
import {
  cancelSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  packSalesOrder,
  shipSalesOrder,
} from "@/modules/sales/service";
import { getActor } from "./helpers";

const today = new Date().toISOString().slice(0, 10);
let aurora: UserActor;
let other: UserActor;
let otherCompany: typeof companies.$inferSelect;

const firstOf = async (actor: UserActor) => {
  const [product] = await db.select().from(products).where(eq(products.companyId, actor.companyId)).limit(1);
  const [from, to] = await db
    .select()
    .from(warehouses)
    .where(eq(warehouses.companyId, actor.companyId))
    .orderBy(warehouses.code);
  const [pos] = await db
    .select()
    .from(salesChannels)
    .where(and(eq(salesChannels.companyId, actor.companyId), eq(salesChannels.code, "POS")));
  return { product, from, to, pos };
};

beforeAll(async () => {
  const { company } = await db.transaction((tx) =>
    provisionCompany(tx, {
      slug: "rival",
      name: "Rival Traders",
      industry: "consumer_goods",
      historyDays: 3,
    }),
  );
  otherCompany = company;
  aurora = await getActor("admin@aurora.test");
  other = await getActor("admin@rival.test");
});

describe("industry templates", () => {
  it.each(INDUSTRY_IDS)("%s starts with working data for every role", async (industry) => {
    const { company, orders, skipped } = await db.transaction((tx) =>
      provisionCompany(tx, {
        slug: `t-${industry}`,
        name: "Template",
        industry,
        historyDays: DEMO_HISTORY_DAYS,
      }),
    );
    expect(orders).toBeGreaterThan(60);
    expect(skipped / (orders + skipped)).toBeLessThan(0.1);
    const scoped = (t: typeof salesOrders | typeof purchaseOrders | typeof stockTransfers) =>
      eq(t.companyId, company.id);
    const statuses = await db
      .selectDistinct({ s: salesOrders.status })
      .from(salesOrders)
      .where(scoped(salesOrders));
    expect(statuses.map((r) => r.s)).toEqual(expect.arrayContaining(["draft", "confirmed", "delivered"]));
    const pos = await db
      .select()
      .from(purchaseOrders)
      .where(scoped(purchaseOrders))
      .orderBy(purchaseOrders.number);
    expect(pos.map((p) => p.status)).toEqual(["pending_approval", "approved"]);
    expect(await db.$count(user, eq(user.companyId, company.id))).toBe(7);
    const perishable = await db.$count(
      products,
      and(eq(products.companyId, company.id), sql`shelf_life_days is not null`),
    );
    expect(perishable > 0).toBe(INDUSTRIES[industry].tracksExpiry);
  });

  it("generates history whose balances, reservations and totals agree with the records", async () => {
    const wrongBalances = await db.execute(sql`
      select sl.id from stock_levels sl
      left join stock_movements m on m.product_id = sl.product_id and m.warehouse_id = sl.warehouse_id
        and m.batch_id is not distinct from sl.batch_id
      group by sl.id having sl.on_hand <> coalesce(sum(m.qty), 0)`);
    expect(wrongBalances).toHaveLength(0);
    const wrongReservations = await db.execute(sql`
      select sl.id from stock_levels sl
      left join (
        select l.product_id, a.warehouse_id, a.batch_id, sum(a.qty) as qty
        from sales_order_allocations a
        join sales_order_lines l on l.id = a.order_line_id
        join sales_orders o on o.id = l.order_id and o.status in ('confirmed', 'packed')
        group by 1, 2, 3
      ) r on r.product_id = sl.product_id and r.warehouse_id = sl.warehouse_id
        and r.batch_id is not distinct from sl.batch_id
      where sl.reserved <> coalesce(r.qty, 0)`);
    expect(wrongReservations).toHaveLength(0);
    const wrongTotals = await db.execute(sql`
      select o.id from sales_orders o join sales_order_lines l on l.order_id = o.id
      group by o.id having o.grand_total <> sum(l.line_total) or o.subtotal + o.tax_total <> o.grand_total`);
    expect(wrongTotals).toHaveLength(0);
    const future = await db.execute(sql`
      select 1 from sales_orders where created_at > now() + interval '1 minute'`);
    expect(future).toHaveLength(0);
  });

  it("continues the numbering and the lifecycle of generated orders", async () => {
    const orders = eq(salesOrders.companyId, other.companyId);
    const before = await db.$count(salesOrders, orders);
    const { product, pos } = await firstOf(other);
    const order = await db.transaction((tx) =>
      createSalesOrder(tx, { channelId: pos.id, lines: [{ productId: product.id, qty: 1 }], actor: other }),
    );
    expect(Number(order.number.slice(-6))).toBe(before + 1);
    const [packed] = await db
      .select()
      .from(salesOrders)
      .where(and(orders, eq(salesOrders.status, "confirmed")));
    await db.transaction(async (tx) => {
      await packSalesOrder(tx, packed.id, other);
      await shipSalesOrder(tx, packed.id, other);
    });
  });

  it("numbers documents separately for each company", async () => {
    const [first] = await db
      .select()
      .from(salesOrders)
      .where(eq(salesOrders.companyId, other.companyId))
      .orderBy(salesOrders.number)
      .limit(1);
    expect(first.number).toMatch(/-000001$/);
  });

  it("leaves nothing behind when creation fails", async () => {
    const before = await db.$count(companies);
    await expect(
      db.transaction((tx) =>
        provisionCompany(tx, { slug: "rival", name: "Copy", industry: "fashion", historyDays: 0 }),
      ),
    ).rejects.toThrow();
    expect(await db.$count(companies)).toBe(before);
    expect(await db.$count(user, eq(user.email, "admin@rival.test"))).toBe(1);
  });
});

describe("company isolation", () => {
  it("does not let one company act on the documents of another", async () => {
    const [order] = await db
      .select()
      .from(salesOrders)
      .where(and(eq(salesOrders.companyId, other.companyId), eq(salesOrders.status, "draft")));
    const [po] = await db
      .select()
      .from(purchaseOrders)
      .where(
        and(eq(purchaseOrders.companyId, other.companyId), eq(purchaseOrders.status, "pending_approval")),
      );
    const [transfer] = await db
      .select()
      .from(stockTransfers)
      .where(eq(stockTransfers.companyId, other.companyId));

    await expect(db.transaction((tx) => confirmSalesOrder(tx, order.id, aurora, today))).rejects.toThrow(
      /not found/,
    );
    await expect(db.transaction((tx) => cancelSalesOrder(tx, order.id, aurora, "x"))).rejects.toThrow(
      /not found/,
    );
    await expect(db.transaction((tx) => approvePurchaseOrder(tx, po.id, aurora))).rejects.toThrow(
      /not found/,
    );
    await expect(db.transaction((tx) => dispatchTransfer(tx, transfer.id, aurora, today))).rejects.toThrow(
      /not found/,
    );
  });

  it("does not accept products, warehouses or channels of another company", async () => {
    const mine = await firstOf(aurora);
    const theirs = await firstOf(other);
    const line = { productId: mine.product.id, qty: 1 };
    const foreign = { productId: theirs.product.id, qty: 1 };

    await expect(
      db.transaction((tx) =>
        createSalesOrder(tx, { channelId: theirs.pos.id, lines: [line], actor: aurora }),
      ),
    ).rejects.toThrow(/channel/);
    await expect(
      db.transaction((tx) =>
        createSalesOrder(tx, { channelId: mine.pos.id, lines: [foreign], actor: aurora }),
      ),
    ).rejects.toThrow(/product/);
    await expect(
      db.transaction((tx) =>
        createTransfer(tx, {
          fromWarehouseId: mine.from.id,
          toWarehouseId: theirs.to.id,
          lines: [line],
          actor: aurora,
        }),
      ),
    ).rejects.toThrow(/warehouse/);
    await expect(
      db.transaction((tx) =>
        adjustStock(tx, {
          productId: theirs.product.id,
          warehouseId: theirs.from.id,
          batchId: null,
          qty: 5,
          reason: "count",
          actor: aurora,
        }),
      ),
    ).rejects.toThrow(/product/i);
  });

  it("identifies the company by its channel key and imports into that company only", async () => {
    const key = demoApiKey(otherCompany.slug);
    expect(key).not.toBe(DEMO_CHANNEL_API_KEY);
    const channel = await authenticateChannel("AMZ", key);
    expect(channel?.companyId).toBe(other.companyId);
    const { order } = await ingestChannelOrder(
      channel!,
      {
        externalRef: "ISO-1",
        shipTo: { name: "A", line1: "B", city: "Pune", stateCode: "27", pincode: "411001" },
        lines: [{ sku: "SNK-CHIP-150", qty: 1 }],
      },
      today,
    );
    expect(order.companyId).toBe(other.companyId);
  });

  it("applies the approval limit of the company", async () => {
    await db.update(companies).set({ approvalLimit: 100 }).where(eq(companies.id, other.companyId));
    const { product, from } = await firstOf(other);
    const supplierId = (await db.query.suppliers.findFirst({
      where: (s, { eq }) => eq(s.companyId, other.companyId),
    }))!.id;
    const status = await db.transaction(async (tx) => {
      const po = await createPurchaseOrder(tx, {
        supplierId,
        warehouseId: from.id,
        lines: [{ productId: product.id, qty: 1 }],
        actor: other,
      });
      return submitPurchaseOrder(tx, po.id, other);
    });
    expect(status).toBe("pending_approval");
  });
});
