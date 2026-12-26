import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getProductOptions, listWarehouses } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";
import { AdjustForm } from "./adjust-form";

export const metadata: Metadata = { title: "Adjust stock" };

export default async function AdjustPage() {
  await requirePagePermission("inventory:adjust");
  const [products, warehouses] = await Promise.all([getProductOptions(), listWarehouses()]);
  return (
    <>
      <PageHeader
        title="Adjust stock"
        back={{ href: "/inventory/stock", label: "Stock on hand" }}
        guide="adjust"
      />
      <AdjustForm
        products={products}
        warehouses={warehouses.map((w) => ({ id: w.id, code: w.code, name: w.name }))}
      />
    </>
  );
}
