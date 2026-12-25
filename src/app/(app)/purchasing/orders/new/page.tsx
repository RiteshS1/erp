import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { getPoFormOptions } from "@/modules/purchasing/queries";
import { requirePagePermission } from "@/server/session";
import { PoForm } from "./po-form";

export const metadata: Metadata = { title: "New purchase order" };

export default async function NewPoPage() {
  await requirePagePermission("purchasing:create");
  const options = await getPoFormOptions();
  return (
    <>
      <PageHeader
        title="New purchase order"
        description="Tip: “Fill from low stock” proposes quantities from reorder points."
      />
      <PoForm options={options} />
    </>
  );
}
