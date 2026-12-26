import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getPoFormOptions } from "@/modules/purchasing/queries";
import { requirePagePermission } from "@/server/session";
import { PoForm } from "./po-form";

export const metadata: Metadata = { title: "New purchase order" };

export default async function NewPoPage() {
  const user = await requirePagePermission("purchasing:create");
  const options = await getPoFormOptions(user.companyId);
  return (
    <>
      <PageHeader
        title="New purchase order"
        back={{ href: "/purchasing/orders", label: "Purchase orders" }}
        guide="newPurchaseOrder"
      />
      <PoForm options={options} />
    </>
  );
}
