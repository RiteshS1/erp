import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products, salesChannels, salesOrders } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { parseRupeesToMinor } from "@/lib/money";
import { confirmSalesOrder, createSalesOrder } from "./service";

/**
 * Inbound order from an external channel (marketplace / website webhook).
 *
 * Integration rules every ERP must follow:
 *  1. AUTHENTICATE the caller (per-channel API key, compared in constant time).
 *  2. VALIDATE the payload strictly — never trust external JSON.
 *  3. Be IDEMPOTENT — webhooks are delivered "at least once"; a retry must not
 *     create a second order. The (channel_id, external_ref) unique index makes
 *     this safe even when two retries arrive at the same millisecond.
 */
export const channelOrderSchema = z.object({
  externalRef: z.string().min(1).max(100),
  shipTo: z.object({
    name: z.string().min(1),
    line1: z.string().min(1),
    city: z.string().min(1),
    stateCode: z.string().regex(/^\d{2}$/, "2-digit GST state code"),
    pincode: z.string().regex(/^\d{6}$/),
    phone: z.string().optional(),
  }),
  lines: z
    .array(
      z.object({
        sku: z.string().min(1),
        qty: z.number().int().positive().max(10_000),
        unitPrice: z.string().describe("rupees, e.g. '199.00'").optional(),
      }),
    )
    .min(1)
    .max(200),
});

export type ChannelOrderPayload = z.infer<typeof channelOrderSchema>;

export async function authenticateChannel(code: string, apiKey: string | null) {
  if (!apiKey) return null;
  const [channel] = await db.select().from(salesChannels).where(eq(salesChannels.code, code.toUpperCase()));
  if (!channel?.isActive || !channel.apiKeyHash) return null;
  const given = Buffer.from(createHash("sha256").update(apiKey).digest("hex"));
  const expected = Buffer.from(channel.apiKeyHash);
  // timingSafeEqual: a normal === leaks how many leading characters matched via response time.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return channel;
}

export async function ingestChannelOrder(channelId: string, payload: ChannelOrderPayload, today: string) {
  const existing = await findByExternalRef(channelId, payload.externalRef);
  if (existing) return { order: existing, created: false };

  const skus = [...new Set(payload.lines.map((l) => l.sku))];
  const productRows = await db
    .select({ id: products.id, sku: products.sku })
    .from(products)
    .where(inArray(products.sku, skus));
  const bySku = new Map(productRows.map((p) => [p.sku, p.id]));
  const unknown = skus.filter((s) => !bySku.has(s));
  if (unknown.length) throw new DomainError("UNKNOWN_SKU", `Unknown SKU(s): ${unknown.join(", ")}`);

  try {
    const order = await db.transaction(async (tx) => {
      const o = await createSalesOrder(tx, {
        channelId,
        externalRef: payload.externalRef,
        shipTo: payload.shipTo,
        lines: payload.lines.map((l) => ({
          productId: bySku.get(l.sku)!,
          qty: l.qty,
          unitPrice: l.unitPrice ? parseRupeesToMinor(l.unitPrice) : undefined,
        })),
        actorId: null, // system user
      });
      // Marketplace orders are auto-confirmed: stock is reserved immediately or the import fails.
      await confirmSalesOrder(tx, o.id, null, today);
      // Re-read: `o` was captured before confirmation and still says "draft".
      const [confirmed] = await tx.select().from(salesOrders).where(eq(salesOrders.id, o.id));
      return confirmed;
    });
    return { order, created: true };
  } catch (err) {
    // Lost a race with a concurrent retry of the same webhook: return the winner's order.
    if (err instanceof DomainError && err.code === "DUPLICATE_EXTERNAL_REF") {
      const winner = await findByExternalRef(channelId, payload.externalRef);
      if (winner) return { order: winner, created: false };
    }
    throw err;
  }
}

async function findByExternalRef(channelId: string, externalRef: string) {
  const [row] = await db
    .select()
    .from(salesOrders)
    .where(and(eq(salesOrders.channelId, channelId), eq(salesOrders.externalRef, externalRef)));
  return row ?? null;
}
