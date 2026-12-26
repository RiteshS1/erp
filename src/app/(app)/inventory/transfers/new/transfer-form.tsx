"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { createTransferAction } from "@/modules/inventory/actions";

export function TransferForm({
  products,
  warehouses,
}: {
  products: { id: string; sku: string; name: string }[];
  warehouses: { id: string; code: string; name: string }[];
}) {
  const [from, setFrom] = useState(warehouses[0]?.id ?? "");
  const [to, setTo] = useState(warehouses[1]?.id ?? "");
  const [lines, setLines] = useState([{ productId: "", qty: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await createTransferAction({
        fromWarehouseId: from,
        toWarehouseId: to,
        lines: lines.filter((l) => l.productId),
      });
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      <FormError message={error} />
      <Card className="grid grid-cols-2 gap-4 p-4">
        <Field label="From" htmlFor="from">
          <Select id="from" value={from} onChange={(e) => setFrom(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="To" htmlFor="to">
          <Select id="to" value={to} onChange={(e) => setTo(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
      </Card>
      <Card>
        <CardHeader
          title="Products"
          action={
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setLines([...lines, { productId: "", qty: 1 }])}
            >
              Add item
            </Button>
          }
        />
        <div className="flex flex-col gap-2 p-4">
          <div className="text-muted grid grid-cols-12 gap-2 text-[13px]" aria-hidden="true">
            <span className="col-span-9">Product</span>
            <span className="col-span-3">Units</span>
          </div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <Select
                aria-label={`Product ${i + 1}`}
                className="col-span-9"
                value={l.productId}
                onChange={(e) =>
                  setLines(lines.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))
                }
              >
                <option value="">Choose a product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </Select>
              <Input
                aria-label={`Quantity ${i + 1}`}
                className="col-span-3"
                type="number"
                min={1}
                value={l.qty}
                onChange={(e) =>
                  setLines(
                    lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)),
                  )
                }
              />
            </div>
          ))}
        </div>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving" : "Create draft transfer"}
        </Button>
      </div>
    </form>
  );
}
