"use client";

import { Trash2 } from "lucide-react";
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
    <form onSubmit={submit} className="flex max-w-5xl flex-col gap-6">
      <FormError message={error} />
      <Card className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
        <Field label="Channel" htmlFor="channel" help="channel">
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
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={channel?.type === "b2b" ? "Customer (required)" : "Customer"} htmlFor="customer">
          <Select id="customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Choose a customer</option>
            {options.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ships from" htmlFor="warehouse">
          <Select id="warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {options.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
      </Card>

      <Card>
        <CardHeader
          title="Items"
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setLines([...lines, { productId: "", qty: 1 }])}
            >
              Add item
            </Button>
          }
        />
        <div className="flex flex-col gap-2 p-4">
          <div className="text-muted grid grid-cols-12 gap-2 text-[13px]" aria-hidden="true">
            <span className="col-span-7">Product</span>
            <span className="col-span-2">Units</span>
            <span className="col-span-2 text-right">Amount</span>
          </div>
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
                  <option value="">Choose a product</option>
                  {options.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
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
                  {p && formatINR(p.sellingPrice * l.qty)}
                </div>
                <button
                  type="button"
                  aria-label={`Remove line ${i + 1}`}
                  className="text-faint hover:text-bad col-span-1 grid h-9 place-items-center"
                  onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : lines)}
                >
                  <Trash2 size={16} strokeWidth={1.75} />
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
          Estimated total with GST{" "}
          <span className="text-ink ml-1 text-lg font-semibold">{formatINR(estimate)}</span>
        </span>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving" : "Save as draft"}
        </Button>
      </div>
    </form>
  );
}
