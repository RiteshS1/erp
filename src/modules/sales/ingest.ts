import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products, salesChannels, salesOrders } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { parseRupeesToMinor } from "@/lib/money";
import { confirmSalesOrder, createSalesOrder } from "./service";

/**
 * Order intake from external channels (marketplace or website webhook).
 *
 *  - Authentication: per-channel API key, compared in constant time.
 *  - Validation: strict schema for the external payload.
 *  - Idempotency: webhooks are delivered at least once. The unique index on
 *    (channel_id, external_ref) guarantees a single order per external id, even when
 *    retries arrive concurrently.
 *
 * Accepted orders are confirmed immediately, so stock is reserved or the import fails.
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
        actorId: null,
      });
      await confirmSalesOrder(tx, o.id, null, today);
      /* Re-read to return the confirmed status. */
      const [confirmed] = await tx.select().from(salesOrders).where(eq(salesOrders.id, o.id));
      return confirmed;
    });
    return { order, created: true };
  } catch (err) {
    /* A concurrent retry imported the order first. */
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
