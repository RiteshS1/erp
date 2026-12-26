"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { salesOrderTransitionAction } from "@/modules/sales/actions";
import type { SalesOrderAction } from "@/modules/sales/state";

const LABELS: Record<SalesOrderAction, string> = {
  confirm: "Confirm & reserve stock",
  pack: "Mark packed",
  ship: "Ship",
  deliver: "Mark delivered",
  cancel: "Cancel order",
};

export function OrderActions({ orderId, actions }: { orderId: string; actions: SalesOrderAction[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  if (actions.length === 0) return null;

  function run(action: SalesOrderAction, reason?: string) {
    setError(null);
    start(async () => {
      const res = await salesOrderTransitionAction(orderId, action, reason);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-row-reverse gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            variant={a === "cancel" ? "secondary" : "primary"}
            disabled={pending}
            onClick={() => (a === "cancel" ? setCancelling(true) : run(a))}
          >
            {LABELS[a]}
          </Button>
        ))}
      </div>
      <FormError message={error} />
      {cancelling && (
        <ReasonDialog
          title="Cancel this order?"
          body="Any stock reserved for it becomes available again. A cancelled order cannot be reopened."
          confirmLabel="Cancel order"
          onConfirm={(reason) => run("cancel", reason)}
          onClose={() => setCancelling(false)}
        />
      )}
    </div>
  );
}
