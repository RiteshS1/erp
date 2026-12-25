"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { formatINR } from "@/lib/money";
import { createPoAction, reorderSuggestionsAction } from "@/modules/purchasing/actions";

type Options = {
  suppliers: { id: string; code: string; name: string }[];
  warehouses: { id: string; code: string; name: string }[];
  products: { id: string; sku: string; name: string; costPrice: number; unitsPerCase: number }[];
};

export function PoForm({ options }: { options: Options }) {
  const [supplierId, setSupplierId] = useState(options.suppliers[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = useState(options.warehouses[0]?.id ?? "");
  const [expectedDate, setExpectedDate] = useState("");
  const [lines, setLines] = useState([{ productId: "", qty: 0 }]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(options.products.map((p) => [p.id, p])), [options.products]);
  const estimate = lines.reduce((s, l) => s + (byId.get(l.productId)?.costPrice ?? 0) * l.qty, 0);

  function prefill() {
    start(async () => {
      const suggestions = await reorderSuggestionsAction(warehouseId);
      setInfo(
        suggestions.length
          ? `Added ${suggestions.length} low-stock products, rounded up to whole cases.`
          : "Nothing is below reorder point here.",
      );
      if (suggestions.length) setLines(suggestions);
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await createPoAction({
        supplierId,
        warehouseId,
        expectedDate: expectedDate || null,
        lines: lines.filter((l) => l.productId && l.qty > 0),
      });
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={error} />
      <Card className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
        <Field label="Supplier" htmlFor="supplier">
          <Select id="supplier" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            {options.suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Deliver to" htmlFor="warehouse">
          <Select id="warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {options.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} — {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Expected delivery" htmlFor="expected">
          <Input
            id="expected"
            type="date"
            value={expectedDate}
            onChange={(e) => setExpectedDate(e.target.value)}
          />
        </Field>
      </Card>
      <Card>
        <CardHeader
          title="Lines"
          action={
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={prefill} disabled={pending}>
                Fill from low stock
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setLines([...lines, { productId: "", qty: 0 }])}
              >
                Add line
              </Button>
            </div>
          }
        />
        {info && (
          <p className="border-line bg-brand-soft text-brand-ink border-b px-4 py-2 text-xs">{info}</p>
        )}
        <div className="flex flex-col gap-2 p-4">
          {lines.map((l, i) => {
            const p = byId.get(l.productId);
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
                  min={0}
                  value={l.qty}
                  onChange={(e) =>
                    setLines(
                      lines.map((x, j) => (j === i ? { ...x, qty: Math.max(0, Number(e.target.value)) } : x)),
                    )
                  }
                />
                <div className="text-muted col-span-3 text-right text-xs tabular-nums">
                  {p
                    ? `${formatINR(p.costPrice * l.qty)} · ${(l.qty / p.unitsPerCase).toFixed(1)} cases`
                    : "—"}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <div className="flex items-center justify-end gap-4">
        <span className="text-muted text-sm">
          Estimated value before GST: <span className="text-ink font-semibold">{formatINR(estimate)}</span>
        </span>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save draft PO"}
        </Button>
      </div>
    </form>
  );
}
