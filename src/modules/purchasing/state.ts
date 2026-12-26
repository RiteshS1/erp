/**
 * Purchase order state machine.
 *
 *   draft -submit-> pending_approval -approve-> approved -receive-> partially_received -receive-> received
 *
 * Submitting below the approval limit goes straight to approved, rejecting returns the
 * order to draft, and cancelling is allowed until goods have been received.
 */
export type PoStatus =
  "draft" | "pending_approval" | "approved" | "partially_received" | "received" | "cancelled";
export type PoAction = "submit" | "approve" | "reject" | "receive" | "cancel";

const FROM: Record<PoAction, PoStatus[]> = {
  submit: ["draft"],
  approve: ["pending_approval"],
  reject: ["pending_approval"],
  receive: ["approved", "partially_received"],
  cancel: ["draft", "pending_approval", "approved"],
};

export function canPo(status: PoStatus, action: PoAction) {
  return FROM[action].includes(status);
}

export function poActions(status: PoStatus): PoAction[] {
  return (Object.keys(FROM) as PoAction[]).filter((a) => canPo(status, a));
}

/** Status after submission, which depends on the order value. */
export function statusAfterSubmit(grandTotalMinor: number, thresholdMinor: number): PoStatus {
  return grandTotalMinor >= thresholdMinor ? "pending_approval" : "approved";
}

/** Status after a goods receipt: received only once every line is complete. */
export function statusAfterReceipt(lines: { qtyOrdered: number; qtyReceived: number }[]): PoStatus {
  return lines.every((l) => l.qtyReceived >= l.qtyOrdered) ? "received" : "partially_received";
}

/** Suggested reorder quantity: top up to twice the reorder point, in whole cases. */
export function suggestReorderQty(available: number, reorderPoint: number, unitsPerCase: number): number {
  const target = reorderPoint * 2;
  const need = Math.max(0, target - available);
  if (need === 0) return 0;
  const caseSize = Math.max(1, unitsPerCase);
  return Math.ceil(need / caseSize) * caseSize;
}
