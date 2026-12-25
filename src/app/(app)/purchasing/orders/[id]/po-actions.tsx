"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FormError, Input } from "@/components/ui/form";
import { Table, Td, Th } from "@/components/ui/table";
import { poTransitionAction, receiveGoodsAction } from "@/modules/purchasing/actions";

type Action = "submit" | "approve" | "reject" | "cancel";
const LABEL: Record<Action, string> = {
  submit: "Submit",
  approve: "Approve",
  reject: "Reject",
  cancel: "Cancel PO",
};

export function PoActions({ poId, actions }: { poId: string; actions: Action[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!actions.length) return null;
  const run = (a: Action) => {
    let reason: string | undefined;
    if (a === "reject") {
      reason = window.prompt("Why are you rejecting this PO?") ?? undefined;
      if (reason === undefined) return;
    }
    start(async () => {
      setError(null);
      const res = await poTransitionAction(poId, a, reason);
      if (!res.ok) setError(res.error);
    });
  };
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            variant={a === "cancel" || a === "reject" ? "secondary" : "primary"}
            disabled={pending}
            onClick={() => run(a)}
          >
            {LABEL[a]}
          </Button>
        ))}
      </div>
      <FormError message={error} />
    </div>
  );
}

type Line = {
  id: string;
  sku: string;
  name: string;
  outstanding: number;
  needsExpiry: boolean;
  needsBatch: boolean;
};

export function ReceiveForm({ poId, lines }: { poId: string; lines: Line[] }) {
  const [rows, setRows] = useState(
    lines.map((l) => ({ poLineId: l.id, qty: l.outstanding, batchNo: "", expiryDate: "" })),
  );
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (i: number, patch: Partial<(typeof rows)[number]>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      setMsg(null);
      const res = await receiveGoodsAction({
        poId,
        lines: rows.map((r) => ({ ...r, expiryDate: r.expiryDate || null })),
      });
      setMsg(
        res.ok
          ? { ok: true, text: `${res.data.grn} posted — stock updated.` }
          : { ok: false, text: res.error },
      );
      // Clear the inputs so the same delivery can't be posted twice by a double click.
      if (res.ok) setRows(rows.map((r) => ({ ...r, qty: 0, batchNo: "", expiryDate: "" })));
    });
  }

  return (
    <Card>
      <CardHeader title="Receive goods (GRN)" />
      <form onSubmit={submit}>
        {msg && (
          <div className="px-4 pt-3">
            {msg.ok ? (
              <p className="bg-ok-soft text-ok rounded-md px-3 py-2 text-sm">{msg.text}</p>
            ) : (
              <FormError message={msg.text} />
            )}
          </div>
        )}
        <Table>
          <thead>
            <tr>
              <Th>SKU</Th>
              <Th align="right">Outstanding</Th>
              <Th>Receive qty</Th>
              <Th>Batch no.</Th>
              <Th>Expiry</Th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.id}>
                <Td>
                  <span className="font-mono text-xs">{l.sku}</span>
                  <div className="text-faint text-[11px]">{l.name}</div>
                </Td>
                <Td align="right">{l.outstanding}</Td>
                <Td>
                  <Input
                    aria-label={`Receive ${l.sku}`}
                    type="number"
                    min={0}
                    max={l.outstanding}
                    className="w-24"
                    value={rows[i].qty}
                    onChange={(e) => set(i, { qty: Number(e.target.value) })}
                  />
                </Td>
                <Td>
                  <Input
                    aria-label={`Batch ${l.sku}`}
                    className="w-36"
                    value={rows[i].batchNo}
                    onChange={(e) => set(i, { batchNo: e.target.value })}
                    required={l.needsBatch && rows[i].qty > 0}
                  />
                </Td>
                <Td>
                  <Input
                    aria-label={`Expiry ${l.sku}`}
                    type="date"
                    className="w-40"
                    value={rows[i].expiryDate}
                    onChange={(e) => set(i, { expiryDate: e.target.value })}
                    required={l.needsExpiry && rows[i].qty > 0}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="flex justify-end p-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Posting…" : "Post goods receipt"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
