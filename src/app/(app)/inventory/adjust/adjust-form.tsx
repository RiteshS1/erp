"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { adjustStockAction, batchesForAction } from "@/modules/inventory/actions";

type Batch = {
  batch_id: string | null;
  batch_no: string | null;
  expiry_date: string | null;
  on_hand: number;
  reserved: number;
};

export function AdjustForm({
  products,
  warehouses,
}: {
  products: { id: string; sku: string; name: string }[];
  warehouses: { id: string; code: string; name: string }[];
}) {
  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchKey, setBatchKey] = useState("");
  const [qty, setQty] = useState(0);
  const [reason, setReason] = useState("Cycle count correction");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!productId || !warehouseId) return;
    let cancelled = false;
    batchesForAction(productId, warehouseId).then((rows) => {
      if (cancelled) return;
      setBatches(rows);
      setBatchKey(rows[0] ? (rows[0].batch_id ?? "none") : "");
    });
    return () => {
      cancelled = true;
    };
  }, [productId, warehouseId]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const res = await adjustStockAction({
        productId,
        warehouseId,
        batchId: batchKey && batchKey !== "none" ? batchKey : null,
        qty,
        reason,
      });
      setMsg(
        res.ok
          ? { ok: true, text: `Adjusted by ${qty > 0 ? "+" : ""}${qty}. Recorded in the movement ledger.` }
          : { ok: false, text: res.error },
      );
      if (res.ok) {
        setQty(0);
        setBatches(await batchesForAction(productId, warehouseId));
      }
    });
  }

  return (
    <form onSubmit={submit}>
      <Card className="grid max-w-2xl grid-cols-1 gap-4 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          {msg &&
            (msg.ok ? (
              <p className="bg-ok-soft text-ok rounded-md px-3 py-2 text-sm">{msg.text}</p>
            ) : (
              <FormError message={msg.text} />
            ))}
        </div>
        <Field label="Product" htmlFor="product">
          <Select id="product" value={productId} onChange={(e) => setProductId(e.target.value)} required>
            <option value="">— Select —</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Warehouse" htmlFor="warehouse">
          <Select id="warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} — {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Batch"
          htmlFor="batch"
          hint="Adjustments are always per batch, so expiry stays traceable."
        >
          <Select
            id="batch"
            value={batchKey}
            onChange={(e) => setBatchKey(e.target.value)}
            required
            disabled={!batches.length}
          >
            {batches.map((b) => (
              <option key={b.batch_id ?? "none"} value={b.batch_id ?? "none"}>
                {b.batch_no ?? "No batch"} · on hand {b.on_hand} · reserved {b.reserved}
                {b.expiry_date ? ` · exp ${b.expiry_date}` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quantity (+ found / − lost)" htmlFor="qty">
          <Input
            id="qty"
            type="number"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            required
          />
        </Field>
        <div className="md:col-span-2">
          <Field label="Reason" htmlFor="reason">
            <Select id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option>Cycle count correction</option>
              <option>Damaged in warehouse</option>
              <option>Expired — written off</option>
              <option>Found during audit</option>
              <option>Sample / promotional use</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end md:col-span-2">
          <Button type="submit" disabled={pending || !productId || qty === 0}>
            {pending ? "Saving…" : "Post adjustment"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
