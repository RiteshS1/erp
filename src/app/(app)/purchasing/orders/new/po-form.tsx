"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { plural } from "@/lib/format";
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
    <form onSubmit={submit} className="flex max-w-5xl flex-col gap-6">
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
                {w.name}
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
          title="Items"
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
                Add item
              </Button>
            </div>
          }
        />
        {info && (
          <p role="status" className="border-line bg-canvas border-b px-4 py-2.5">
            {info}
          </p>
        )}
        <div className="flex flex-col gap-2 p-4">
          <div className="text-muted grid grid-cols-12 gap-2 text-[13px]" aria-hidden="true">
            <span className="col-span-7">Product</span>
            <span className="col-span-2">Units</span>
            <span className="col-span-3 text-right">Amount</span>
          </div>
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
                  min={0}
                  value={l.qty}
                  onChange={(e) =>
                    setLines(
                      lines.map((x, j) => (j === i ? { ...x, qty: Math.max(0, Number(e.target.value)) } : x)),
                    )
                  }
                />
                <div className="col-span-3 text-right tabular-nums">
                  {p && (
                    <>
                      {formatINR(p.costPrice * l.qty)}
                      <div className="text-faint text-xs">
                        {plural(Math.round((l.qty / p.unitsPerCase) * 10) / 10, "case")} of {p.unitsPerCase}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <div className="flex items-center justify-end gap-4">
        <span className="text-muted text-sm">
          Estimated value before GST{" "}
          <span className="text-ink ml-1 text-lg font-semibold">{formatINR(estimate)}</span>
        </span>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving" : "Save draft PO"}
        </Button>
      </div>
    </form>
  );
}
