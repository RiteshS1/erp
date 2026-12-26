"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { toActionResult, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/server/session";
import {
  cancelSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  deliverSalesOrder,
  packSalesOrder,
  shipSalesOrder,
} from "./service";
import type { SalesOrderAction } from "./state";

/**
 * Sales server actions. Each action authorises the caller, validates its input and
 * delegates to the service inside a transaction. Business rules live in the service.
 */
const createSchema = z.object({
  channelId: z.uuid(),
  customerId: z.uuid().nullable(),
  warehouseId: z.uuid().nullable(),
  notes: z.string().max(500).nullable(),
  lines: z
    .array(z.object({ productId: z.uuid(), qty: z.number().int().positive().max(1_000_000) }))
    .min(1)
    .max(200),
});

export type CreateOrderInput = z.infer<typeof createSchema>;

export async function createSalesOrderAction(input: CreateOrderInput): Promise<ActionResult<{ id: string }>> {
  const result = await toActionResult(async () => {
    const user = await requireActionPermission("sales:create");
    const data = createSchema.parse(input);
    const order = await db.transaction((tx) => createSalesOrder(tx, { ...data, actorId: user.id }));
    return { id: order.id };
  });
  if (result.ok) {
    revalidatePath("/sales/orders");
    redirect(`/sales/orders/${result.data.id}`);
  }
  return result;
}

const PERMISSION: Record<SalesOrderAction, "sales:create" | "sales:fulfil"> = {
  confirm: "sales:create",
  cancel: "sales:create",
  pack: "sales:fulfil",
  ship: "sales:fulfil",
  deliver: "sales:fulfil",
};

export async function salesOrderTransitionAction(
  orderId: string,
  action: SalesOrderAction,
  reason?: string,
): Promise<ActionResult> {
  const result = await toActionResult(async () => {
    const user = await requireActionPermission(PERMISSION[action]);
    const today = new Date().toISOString().slice(0, 10);
    await db.transaction(async (tx) => {
      switch (action) {
        case "confirm":
          return confirmSalesOrder(tx, orderId, user.id, today);
        case "pack":
          return packSalesOrder(tx, orderId, user.id);
        case "ship":
          return shipSalesOrder(tx, orderId, user.id);
        case "deliver":
          return deliverSalesOrder(tx, orderId, user.id);
        case "cancel":
          return cancelSalesOrder(tx, orderId, user.id, reason?.trim() || "No reason given");
      }
    });
    return undefined;
  });
  revalidatePath(`/sales/orders/${orderId}`);
  revalidatePath("/sales/orders");
  return result;
}
