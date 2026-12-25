"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form";
import { transferAction } from "@/modules/inventory/actions";

export function TransferActions({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (a: "dispatch" | "receive" | "cancel") =>
    start(async () => {
      setError(null);
      const res = await transferAction(id, a);
      if (!res.ok) setError(res.error);
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {status === "draft" && (
          <>
            <Button variant="secondary" disabled={pending} onClick={() => run("cancel")}>
              Cancel
            </Button>
            <Button disabled={pending} onClick={() => run("dispatch")}>
              Dispatch
            </Button>
          </>
        )}
        {status === "in_transit" && (
          <Button disabled={pending} onClick={() => run("receive")}>
            Receive at destination
          </Button>
        )}
      </div>
      <FormError message={error} />
    </div>
  );
}
