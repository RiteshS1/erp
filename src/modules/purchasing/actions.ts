"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { toActionResult, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/server/session";
import { getReorderSuggestions } from "./queries";
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  createPurchaseOrder,
  receiveGoods,
  rejectPurchaseOrder,
  submitPurchaseOrder,
} from "./service";

/**
 * Purchasing server actions. Each action authorises the caller, validates its input and
 * delegates to the service inside a transaction.
 */
const createSchema = z.object({
  supplierId: z.uuid(),
  warehouseId: z.uuid(),
  expectedDate: z.iso.date().nullable(),
  lines: z
    .array(z.object({ productId: z.uuid(), qty: z.number().int().positive() }))
    .min(1)
    .max(200),
});

export async function createPoAction(
  input: z.infer<typeof createSchema>,
): Promise<ActionResult<{ id: string }>> {
  const res = await toActionResult(async () => {
    const user = await requireActionPermission("purchasing:create");
    const data = createSchema.parse(input);
    const po = await db.transaction((tx) => createPurchaseOrder(tx, { ...data, actor: user }));
    return { id: po.id };
  });
  if (res.ok) {
    revalidatePath("/purchasing/orders");
    redirect(`/purchasing/orders/${res.data.id}`);
  }
  return res;
}

export async function reorderSuggestionsAction(warehouseId: string) {
  const user = await requireActionPermission("purchasing:create");
  return getReorderSuggestions(user.companyId, z.uuid().parse(warehouseId));
}

export async function poTransitionAction(
  poId: string,
  action: "submit" | "approve" | "reject" | "cancel",
  reason?: string,
): Promise<ActionResult> {
  const res = await toActionResult(async () => {
    const perm = action === "approve" || action === "reject" ? "purchasing:approve" : "purchasing:create";
    const user = await requireActionPermission(perm);
    await db.transaction(async (tx) => {
      if (action === "submit") await submitPurchaseOrder(tx, poId, user);
      else if (action === "approve") await approvePurchaseOrder(tx, poId, user);
      else if (action === "reject")
        await rejectPurchaseOrder(tx, poId, user, reason?.trim() || "No reason given");
      else await cancelPurchaseOrder(tx, poId, user);
    });
    return undefined;
  });
  revalidatePath(`/purchasing/orders/${poId}`);
  revalidatePath("/purchasing/orders");
  return res;
}

const receiveSchema = z.object({
  poId: z.uuid(),
  lines: z.array(
    z.object({
      poLineId: z.uuid(),
      qty: z.number().int().min(0),
      batchNo: z.string().max(50),
      expiryDate: z.iso.date().nullable(),
    }),
  ),
});

export async function receiveGoodsAction(
  input: z.infer<typeof receiveSchema>,
): Promise<ActionResult<{ grn: string }>> {
  const res = await toActionResult(async () => {
    const user = await requireActionPermission("purchasing:receive");
    const data = receiveSchema.parse(input);
    const { grn } = await db.transaction((tx) => receiveGoods(tx, { ...data, actor: user }));
    return { grn: grn.number };
  });
  revalidatePath(`/purchasing/orders/${input.poId}`);
  revalidatePath("/inventory/stock");
  return res;
}
