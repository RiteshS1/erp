"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FormError, FormSuccess, Input } from "@/components/ui/form";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { Sub, Table, Td, Th } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatQty } from "@/lib/format";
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
  const [rejecting, setRejecting] = useState(false);
  if (!actions.length) return null;
  const run = (a: Action, reason?: string) =>
    start(async () => {
      setError(null);
      const res = await poTransitionAction(poId, a, reason);
      if (!res.ok) setError(res.error);
    });
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-row-reverse gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            variant={a === "cancel" || a === "reject" ? "secondary" : "primary"}
            disabled={pending}
            onClick={() => (a === "reject" ? setRejecting(true) : run(a))}
          >
            {LABEL[a]}
          </Button>
        ))}
      </div>
      <FormError message={error} />
      {rejecting && (
        <ReasonDialog
          title="Reject this purchase order?"
          body="It goes back to the buyer as a draft, with your reason in the history."
          confirmLabel="Reject"
          onConfirm={(reason) => run("reject", reason)}
          onClose={() => setRejecting(false)}
        />
      )}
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

export function ReceiveForm({
  poId,
  lines,
  batchLabel,
  tracksExpiry,
}: {
  poId: string;
  lines: Line[];
  batchLabel: string;
  tracksExpiry: boolean;
}) {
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
          ? { ok: true, text: `${res.data.grn} posted. Stock is updated.` }
          : { ok: false, text: res.error },
      );
      /* Reset the form so the same delivery cannot be submitted twice. */
      if (res.ok) setRows(rows.map((r) => ({ ...r, qty: 0, batchNo: "", expiryDate: "" })));
    });
  }

  return (
    <Card>
      <CardHeader title="Receive goods (GRN)" />
      <p className="text-muted px-4 pt-3 leading-5">
        Enter what you counted, not what was ordered. Set a quantity to 0 for items that did not arrive.
      </p>
      <form onSubmit={submit}>
        {msg && (
          <div className="px-4 pt-3">
            {msg.ok ? <FormSuccess message={msg.text} /> : <FormError message={msg.text} />}
          </div>
        )}
        <Table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th align="right">Still due</Th>
              <Th>Counted</Th>
              <Th>
                <Term id="batch">{batchLabel}</Term>
              </Th>
              {tracksExpiry && <Th>Expiry</Th>}
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.id}>
                <Td>
                  <span className="font-medium">{l.name}</span>
                  <Sub>
                    <span className="code">{l.sku}</span>
                  </Sub>
                </Td>
                <Td align="right">{formatQty(l.outstanding)}</Td>
                <Td>
                  <Input
                    aria-label={`Receive ${l.sku}`}
                    type="number"
                    min={0}
                    max={l.outstanding}
                    className="min-w-24"
                    value={rows[i].qty}
                    onChange={(e) => set(i, { qty: Number(e.target.value) })}
                  />
                </Td>
                <Td>
                  <Input
                    aria-label={`${batchLabel} ${l.sku}`}
                    className="min-w-36"
                    value={rows[i].batchNo}
                    onChange={(e) => set(i, { batchNo: e.target.value })}
                    required={l.needsBatch && rows[i].qty > 0}
                  />
                </Td>
                {tracksExpiry && (
                  <Td>
                    <Input
                      aria-label={`Expiry ${l.sku}`}
                      type="date"
                      className="min-w-40"
                      value={rows[i].expiryDate}
                      onChange={(e) => set(i, { expiryDate: e.target.value })}
                      required={l.needsExpiry && rows[i].qty > 0}
                    />
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="border-line flex justify-end border-t p-4">
          <Button type="submit" disabled={pending}>
            {pending ? "Posting" : "Post goods receipt"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
