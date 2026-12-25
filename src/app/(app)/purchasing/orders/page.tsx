import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { listPurchaseOrders } from "@/modules/purchasing/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Purchase orders" };

const STATUSES = ["draft", "pending_approval", "approved", "partially_received", "received", "cancelled"];

export default async function PurchaseOrdersPage({ searchParams }: PageProps<"/purchasing/orders">) {
  const user = await requirePagePermission("purchasing:view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const rows = await listPurchaseOrders(status);
  return (
    <>
      <PageHeader
        title="Purchase orders"
        description="POs of ₹1,00,000 or more need approval from someone other than the buyer."
        actions={
          can(user.role, "purchasing:create") && (
            <ButtonLink href="/purchasing/orders/new">New purchase order</ButtonLink>
          )
        }
      />
      <Card>
        <div className="border-line border-b px-3 py-2.5">
          <FilterTabs
            basePath="/purchasing/orders"
            param="status"
            current={status}
            options={[{ label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s.replace("_", " ") }))]}
          />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>PO</Th>
              <Th>Supplier</Th>
              <Th>Deliver to</Th>
              <Th>Expected</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow colSpan={6}>No purchase orders yet.</EmptyRow>}
            {rows.map((po) => (
              <tr key={po.id} className="hover:bg-sunken/50">
                <Td>
                  <Link
                    href={`/purchasing/orders/${po.id}`}
                    className="text-brand font-medium hover:underline"
                  >
                    {po.number}
                  </Link>
                </Td>
                <Td>{po.supplier}</Td>
                <Td className="text-muted">{po.warehouse}</Td>
                <Td className="text-muted">{po.expectedDate ?? "—"}</Td>
                <Td>
                  <StatusBadge status={po.status} />
                </Td>
                <Td align="right">{formatINR(po.grandTotal)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
