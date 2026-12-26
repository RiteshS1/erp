import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getSalesFormOptions } from "@/modules/sales/queries";
import { requirePagePermission } from "@/server/session";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "New sales order" };

export default async function NewSalesOrderPage() {
  const user = await requirePagePermission("sales:create");
  const options = await getSalesFormOptions(user.companyId);
  return (
    <>
      <PageHeader
        title="New sales order"
        back={{ href: "/sales/orders", label: "Sales orders" }}
        guide="newSalesOrder"
      />
      <OrderForm options={options} />
    </>
  );
}
