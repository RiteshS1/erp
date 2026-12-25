import { z } from "zod";
import { DomainError } from "@/lib/errors";
import { authenticateChannel, channelOrderSchema, ingestChannelOrder } from "@/modules/sales/ingest";

/**
 * POST /api/channels/AMZ/orders
 * Headers: x-api-key: <channel key>
 * 201 = created, 200 = already imported (idempotent replay), 4xx = caller's fault.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/channels/[code]/orders">) {
  const { code } = await ctx.params;
  const channel = await authenticateChannel(code, request.headers.get("x-api-key"));
  if (!channel) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const parsed = channelOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid payload", details: z.flattenError(parsed.error) },
      { status: 422 },
    );
  }

  try {
    const { order, created } = await ingestChannelOrder(
      channel.id,
      parsed.data,
      new Date().toISOString().slice(0, 10),
    );
    return Response.json(
      { id: order.id, number: order.number, status: order.status, created },
      { status: created ? 201 : 200 },
    );
  } catch (err) {
    if (err instanceof DomainError) {
      // 409 Conflict: the request was valid but can't be fulfilled right now (e.g. no stock).
      return Response.json({ error: err.message, code: err.code }, { status: 409 });
    }
    console.error(err);
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
}
