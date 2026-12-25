"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { formatINR } from "@/lib/money";
import { createSalesOrderAction } from "@/modules/sales/actions";

type Options = {
  channels: { id: string; code: string; name: string; type: string; defaultWarehouseId: string | null }[];
  customers: { id: string; name: string; code: string; type: string }[];
  warehouses: { id: string; code: string; name: string }[];
  products: { id: string; sku: string; name: string; sellingPrice: number; gstRateBps: number }[];
};

export function OrderForm({ options }: { options: Options }) {
  const [channelId, setChannelId] = useState(options.channels[0]?.id ?? "");
  const channel = options.channels.find((c) => c.id === channelId);
  const [customerId, setCustomerId] = useState("");
  const [warehouseId, setWarehouseId] = useState(channel?.defaultWarehouseId ?? "");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([{ productId: "", qty: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const productById = useMemo(() => new Map(options.products.map((p) => [p.id, p])), [options.products]);
  // A client-side ESTIMATE for the user. The server recalculates authoritatively — never trust totals from the browser.
  const estimate = lines.reduce((sum, l) => {
    const p = productById.get(l.productId);
    return p ? sum + Math.round(p.sellingPrice * l.qty * (1 + p.gstRateBps / 10_000)) : sum;
  }, 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await createSalesOrderAction({
        channelId,
        customerId: customerId || null,
        warehouseId: warehouseId || null,
        notes: notes || null,
        lines: lines.filter((l) => l.productId),
      });
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={error} />
      <Card className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
        <Field label="Channel" htmlFor="channel">
          <Select
            id="channel"
            value={channelId}
            onChange={(e) => {
              setChannelId(e.target.value);
              setWarehouseId(options.channels.find((c) => c.id === e.target.value)?.defaultWarehouseId ?? "");
            }}
          >
            {options.channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={channel?.type === "b2b" ? "Customer (required)" : "Customer"} htmlFor="customer">
          <Select id="customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">— Select —</option>
            {options.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Fulfil from" htmlFor="warehouse">
          <Select id="warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {options.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} — {w.name}
              </option>
            ))}
          </Select>
        </Field>
      </Card>

      <Card>
        <CardHeader
          title="Lines"
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setLines([...lines, { productId: "", qty: 1 }])}
            >
              Add line
            </Button>
          }
        />
        <div className="flex flex-col gap-2 p-4">
          {lines.map((l, i) => {
            const p = productById.get(l.productId);
            return (
              <div key={i} className="grid grid-cols-12 items-center gap-2">
                <Select
                  aria-label={`Product ${i + 1}`}
                  className="col-span-7"
                  value={l.productId}
                  onChange={(e) =>
                    setLines(lines.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))
                  }
                >
                  <option value="">— Product —</option>
                  {options.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name}
                    </option>
                  ))}
                </Select>
                <Input
                  aria-label={`Quantity ${i + 1}`}
                  className="col-span-2"
                  type="number"
                  min={1}
                  value={l.qty}
                  onChange={(e) =>
                    setLines(
                      lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)),
                    )
                  }
                />
                <div className="text-muted col-span-2 text-right text-sm tabular-nums">
                  {p ? formatINR(p.sellingPrice * l.qty) : "—"}
                </div>
                <button
                  type="button"
                  aria-label={`Remove line ${i + 1}`}
                  className="text-faint hover:text-bad col-span-1 text-sm"
                  onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : lines)}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-4">
        <Field label="Notes" htmlFor="notes">
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        </Field>
      </Card>

      <div className="flex items-center justify-end gap-4">
        <span className="text-muted text-sm">
          Estimated total incl. GST: <span className="text-ink font-semibold">{formatINR(estimate)}</span>
        </span>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save as draft"}
        </Button>
      </div>
    </form>
  );
}
