"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FormError, FormSuccess, Input, Select } from "@/components/ui/form";
import { formatDate } from "@/lib/format";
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
  batchLabel,
  tracksExpiry,
}: {
  products: { id: string; sku: string; name: string }[];
  warehouses: { id: string; code: string; name: string }[];
  batchLabel: string;
  tracksExpiry: boolean;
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
          ? { ok: true, text: `Adjusted by ${qty > 0 ? "+" : ""}${qty}. Recorded in the stock ledger.` }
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
      <Card className="grid max-w-3xl grid-cols-1 gap-5 p-6 md:grid-cols-2">
        {msg && (
          <div className="md:col-span-2">
            {msg.ok ? <FormSuccess message={msg.text} /> : <FormError message={msg.text} />}
          </div>
        )}
        <Field label="Product" htmlFor="product">
          <Select id="product" value={productId} onChange={(e) => setProductId(e.target.value)} required>
            <option value="">Choose a product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sku})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Warehouse" htmlFor="warehouse">
          <Select id="warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={batchLabel}
          htmlFor="batch"
          help="batch"
          hint={batches.length ? undefined : "Choose a product and warehouse first."}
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
                {b.batch_no ?? `No ${batchLabel.toLowerCase()}`}: {b.on_hand} on hand, {b.reserved} reserved
                {b.expiry_date ? `, expires ${formatDate(b.expiry_date)}` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Change in units" htmlFor="qty" hint="Minus for lost or damaged, plus for found.">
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
              {tracksExpiry && <option>Expired, written off</option>}
              <option>Found during audit</option>
              <option>Sample / promotional use</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end md:col-span-2">
          <Button type="submit" disabled={pending || !productId || qty === 0}>
            {pending ? "Saving" : "Post adjustment"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
