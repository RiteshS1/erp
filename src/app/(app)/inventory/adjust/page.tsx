import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getProductOptions, listWarehouses } from "@/modules/inventory/queries";
import { getCurrentProfile, requirePagePermission } from "@/server/session";
import { AdjustForm } from "./adjust-form";

export const metadata: Metadata = { title: "Adjust stock" };

export default async function AdjustPage() {
  const user = await requirePagePermission("inventory:adjust");
  const { terms, tracksExpiry } = await getCurrentProfile();
  const [products, warehouses] = await Promise.all([
    getProductOptions(user.companyId),
    listWarehouses(user.companyId),
  ]);
  return (
    <>
      <PageHeader
        title="Adjust stock"
        back={{ href: "/inventory/stock", label: "Stock on hand" }}
        guide="adjust"
      />
      <AdjustForm
        products={products}
        batchLabel={terms.batch}
        tracksExpiry={tracksExpiry}
        warehouses={warehouses.map((w) => ({ id: w.id, code: w.code, name: w.name }))}
      />
    </>
  );
}
