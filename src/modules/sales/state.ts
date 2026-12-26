/**
 * Sales order state machine. All permitted transitions are declared in one table, used by
 * the interface to offer actions and by the service to authorise them. Goods that have
 * shipped can no longer be cancelled; they are handled as a return.
 */
export type SalesOrderStatus = "draft" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
export type SalesOrderAction = "confirm" | "pack" | "ship" | "deliver" | "cancel";

const TRANSITIONS: Record<SalesOrderAction, { from: SalesOrderStatus[]; to: SalesOrderStatus }> = {
  confirm: { from: ["draft"], to: "confirmed" },
  pack: { from: ["confirmed"], to: "packed" },
  ship: { from: ["packed"], to: "shipped" },
  deliver: { from: ["shipped"], to: "delivered" },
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

/** Statuses in which stock is reserved but has not left the warehouse. */
export const RESERVED_STATUSES: SalesOrderStatus[] = ["confirmed", "packed"];
