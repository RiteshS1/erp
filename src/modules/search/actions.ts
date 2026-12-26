"use server";

import { and, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { products, purchaseOrders, salesOrders, stockTransfers } from "@/db/schema";
import { humanize } from "@/lib/format";
import { containsPattern } from "@/lib/like";
import { can } from "@/lib/rbac";
import { getCurrentUser } from "@/server/session";

const LIMIT = 5;

/**
 * Quick find across documents and products. Each record type is searched only if the user
 * may view it, so results never exceed what the screens expose.
 */
export async function findRecords(query: string) {
  const user = await getCurrentUser();
  if (!user || typeof query !== "string") return [];
  const q = query.slice(0, 50);
  if (q.trim().length < 2) return [];
  const like = containsPattern(q);

  const [orders, pos, transfers, skus] = await Promise.all([
    can(user.role, "sales:view")
      ? db
          .select({ id: salesOrders.id, number: salesOrders.number, status: salesOrders.status })
          .from(salesOrders)
          .where(
            and(
              eq(salesOrders.companyId, user.companyId),
              or(ilike(salesOrders.number, like), ilike(salesOrders.externalRef, like)),
            ),
          )
          .limit(LIMIT)
      : [],
    can(user.role, "purchasing:view")
      ? db
          .select({ id: purchaseOrders.id, number: purchaseOrders.number, status: purchaseOrders.status })
          .from(purchaseOrders)
          .where(and(eq(purchaseOrders.companyId, user.companyId), ilike(purchaseOrders.number, like)))
          .limit(LIMIT)
      : [],
    can(user.role, "inventory:view")
      ? db
          .select({ id: stockTransfers.id, number: stockTransfers.number, status: stockTransfers.status })
          .from(stockTransfers)
          .where(and(eq(stockTransfers.companyId, user.companyId), ilike(stockTransfers.number, like)))
          .limit(LIMIT)
      : [],
    can(user.role, "inventory:view")
      ? db
          .select({ sku: products.sku, name: products.name })
          .from(products)
          .where(
            and(
              eq(products.companyId, user.companyId),
              or(ilike(products.sku, like), ilike(products.name, like)),
            ),
          )
          .limit(LIMIT)
      : [],
  ]);

  return [
    ...orders.map((r) => ({
      href: `/sales/orders/${r.id}`,
      title: r.number,
      detail: `Sales order, ${humanize(r.status)}`,
    })),
    ...pos.map((r) => ({
      href: `/purchasing/orders/${r.id}`,
      title: r.number,
      detail: `Purchase order, ${humanize(r.status)}`,
    })),
    ...transfers.map((r) => ({
      href: `/inventory/transfers/${r.id}`,
      title: r.number,
      detail: `Transfer, ${humanize(r.status)}`,
    })),
    ...skus.map((r) => ({
      href: `/inventory/stock?q=${encodeURIComponent(r.sku)}`,
      title: r.name,
      detail: `Stock for ${r.sku}`,
    })),
  ];
}
