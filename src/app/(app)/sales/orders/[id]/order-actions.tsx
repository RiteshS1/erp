"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form";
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

  if (actions.length === 0) return null;

  function run(action: SalesOrderAction) {
    let reason: string | undefined;
    if (action === "cancel") {
      reason = window.prompt("Reason for cancelling?") ?? undefined;
      if (reason === undefined) return;
    }
    setError(null);
    start(async () => {
      const res = await salesOrderTransitionAction(orderId, action, reason);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            variant={a === "cancel" ? "secondary" : "primary"}
            disabled={pending}
            onClick={() => run(a)}
          >
            {LABELS[a]}
          </Button>
        ))}
      </div>
      <FormError message={error} />
    </div>
  );
}
