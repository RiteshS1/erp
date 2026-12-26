"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { toActionResult, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/server/session";
import { adjustStock, cancelTransfer, createTransfer, dispatchTransfer, receiveTransfer } from "./service";

/**
 * SERVER ACTIONS: functions the browser can call. Each one is a public endpoint, so each one
 * checks the permission, validates the input, opens a transaction, and only then calls the service.
 */
const adjustSchema = z.object({
  productId: z.uuid(),
  warehouseId: z.uuid(),
  batchId: z.uuid().nullable(),
  qty: z
    .number()
    .int()
    .refine((n) => n !== 0, "Quantity cannot be zero"),
  reason: z.string().trim().min(3, "Give a reason").max(200),
});

export async function adjustStockAction(input: z.infer<typeof adjustSchema>): Promise<ActionResult> {
  const res = await toActionResult(async () => {
    const user = await requireActionPermission("inventory:adjust");
    const data = adjustSchema.parse(input);
    await db.transaction((tx) => adjustStock(tx, { ...data, actorId: user.id }));
    return undefined;
  });
  revalidatePath("/inventory/stock");
  return res;
}

const transferSchema = z.object({
  fromWarehouseId: z.uuid(),
  toWarehouseId: z.uuid(),
  notes: z.string().max(500).optional(),
  lines: z.array(z.object({ productId: z.uuid(), qty: z.number().int().positive() })).min(1),
});

export async function createTransferAction(
  input: z.infer<typeof transferSchema>,
): Promise<ActionResult<{ id: string }>> {
  const res = await toActionResult(async () => {
    const user = await requireActionPermission("inventory:transfer");
    const data = transferSchema.parse(input);
    const t = await db.transaction((tx) => createTransfer(tx, { ...data, actorId: user.id }));
    return { id: t.id };
  });
  if (res.ok) redirect(`/inventory/transfers/${res.data.id}`);
  return res;
}

export async function transferAction(
  id: string,
  action: "dispatch" | "receive" | "cancel",
): Promise<ActionResult> {
  const res = await toActionResult(async () => {
    const user = await requireActionPermission("inventory:transfer");
    const today = new Date().toISOString().slice(0, 10);
    await db.transaction((tx) =>
      action === "dispatch"
        ? dispatchTransfer(tx, id, user.id, today)
        : action === "receive"
          ? receiveTransfer(tx, id, user.id)
          : cancelTransfer(tx, id, user.id),
    );
    return undefined;
  });
  revalidatePath(`/inventory/transfers/${id}`);
  revalidatePath("/inventory/transfers");
  return res;
}

/** Batch picker data for the adjustment form (called from the client). */
export async function batchesForAction(productId: string, warehouseId: string) {
  await requireActionPermission("inventory:view");
  const { getBatchesForStock } = await import("./queries");
  const rows = await getBatchesForStock(z.uuid().parse(productId), z.uuid().parse(warehouseId));
  return [...rows];
}
