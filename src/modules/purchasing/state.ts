/**
 * Purchase order state machine (procure-to-pay).
 *
 *   draft ─submit─▶ pending_approval ─approve─▶ approved ─receive─▶ partially_received ─receive─▶ received
 *     ▲                  │                         (below threshold, submit goes straight to approved)
 *     └─────reject───────┘
 *   cancel: allowed until any goods have been received.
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

/** Where `submit` lands depends on the order value: big POs need a second person. */
export function statusAfterSubmit(grandTotalMinor: number, thresholdMinor: number): PoStatus {
  return grandTotalMinor >= thresholdMinor ? "pending_approval" : "approved";
}

/** After a goods receipt: fully received only when every line is complete. */
export function statusAfterReceipt(lines: { qtyOrdered: number; qtyReceived: number }[]): PoStatus {
  return lines.every((l) => l.qtyReceived >= l.qtyOrdered) ? "received" : "partially_received";
}

/** Suggested reorder quantity: top up to 2x reorder point, rounded up to whole cases. */
export function suggestReorderQty(available: number, reorderPoint: number, unitsPerCase: number): number {
  const target = reorderPoint * 2;
  const need = Math.max(0, target - available);
  if (need === 0) return 0;
  const caseSize = Math.max(1, unitsPerCase);
  return Math.ceil(need / caseSize) * caseSize;
}
