/**
 * Sales order STATE MACHINE.
 *
 * Instead of `if (status === "confirmed" || status === "packed")` sprinkled across
 * the codebase, every allowed move is listed in ONE table. The UI asks this table
 * which buttons to show; the service asks it whether an action is legal.
 */
export type SalesOrderStatus = "draft" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
export type SalesOrderAction = "confirm" | "pack" | "ship" | "deliver" | "cancel";

const TRANSITIONS: Record<SalesOrderAction, { from: SalesOrderStatus[]; to: SalesOrderStatus }> = {
  confirm: { from: ["draft"], to: "confirmed" },
  pack: { from: ["confirmed"], to: "packed" },
  ship: { from: ["packed"], to: "shipped" },
  deliver: { from: ["shipped"], to: "delivered" },
  // Once goods have left the building you can't "cancel" — that's a return.
  cancel: { from: ["draft", "confirmed", "packed"], to: "cancelled" },
};

export function canTransition(status: SalesOrderStatus, action: SalesOrderAction): boolean {
  return TRANSITIONS[action].from.includes(status);
}

export function nextStatus(status: SalesOrderStatus, action: SalesOrderAction): SalesOrderStatus | null {
  return canTransition(status, action) ? TRANSITIONS[action].to : null;
}

export function availableActions(status: SalesOrderStatus): SalesOrderAction[] {
  return (Object.keys(TRANSITIONS) as SalesOrderAction[]).filter((a) => canTransition(status, a));
}

/** Statuses in which stock is reserved (earmarked) but has not left yet. */
export const RESERVED_STATUSES: SalesOrderStatus[] = ["confirmed", "packed"];
