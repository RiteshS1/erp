import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getProductOptions, listWarehouses } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";
import { TransferForm } from "./transfer-form";

export const metadata: Metadata = { title: "New transfer" };

export default async function NewTransferPage() {
  const user = await requirePagePermission("inventory:transfer");
  const [products, warehouses] = await Promise.all([
    getProductOptions(user.companyId),
    listWarehouses(user.companyId),
  ]);
  return (
    <>
      <PageHeader
        title="New stock transfer"
        back={{ href: "/inventory/transfers", label: "Transfers" }}
        guide="newTransfer"
      />
      <TransferForm
        products={products}
        warehouses={warehouses.map((w) => ({ id: w.id, code: w.code, name: w.name }))}
      />
    </>
  );
}
