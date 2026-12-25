import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getSalesFormOptions } from "@/modules/sales/queries";
import { requirePagePermission } from "@/server/session";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "New sales order" };

export default async function NewSalesOrderPage() {
  await requirePagePermission("sales:create");
  const options = await getSalesFormOptions();
  return (
    <>
      <PageHeader
        title="New sales order"
        description="Saved as a draft. Confirming it reserves stock (FEFO)."
      />
      <OrderForm options={options} />
    </>
  );
}
