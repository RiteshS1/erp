import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyRow, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatDate, humanize } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { countPurchaseOrdersByStatus, listPurchaseOrders } from "@/modules/purchasing/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Purchase orders" };

const STATUSES = ["draft", "pending_approval", "approved", "partially_received", "received", "cancelled"];

export default async function PurchaseOrdersPage({ searchParams }: PageProps<"/purchasing/orders">) {
  const user = await requirePagePermission("purchasing:view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const [rows, counts] = await Promise.all([
    listPurchaseOrders(user.companyId, status),
    countPurchaseOrdersByStatus(user.companyId),
  ]);
  return (
    <>
      <PageHeader
        title="Purchase orders"
        guide="purchaseOrders"
        actions={
          can(user.role, "purchasing:create") && (
            <ButtonLink href="/purchasing/orders/new">New purchase order</ButtonLink>
          )
        }
      />
      <Card>
        <FilterTabs
          basePath="/purchasing/orders"
          param="status"
          current={status}
          options={[
            { label: "All" },
            ...STATUSES.map((s) => ({
              value: s,
              label: humanize(s[0].toUpperCase() + s.slice(1)),
              count: counts.get(s) ?? 0,
            })),
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>
                <Term id="po">Order</Term>
              </Th>
              <Th>Supplier</Th>
              <Th>Deliver to</Th>
              <Th>Expected</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={6}>
                {status
                  ? `No purchase orders are ${humanize(status)}.`
                  : "No purchase orders yet. Raise one when stock runs low."}
              </EmptyRow>
            )}
            {rows.map((po) => (
              <Tr key={po.id}>
                <Td>
                  <Link href={`/purchasing/orders/${po.id}`} className={`${linkClass} code`}>
                    {po.number}
                  </Link>
                </Td>
                <Td>{po.supplier}</Td>
                <Td className="code">{po.warehouse}</Td>
                <Td className="whitespace-nowrap">{formatDate(po.expectedDate)}</Td>
                <Td>
                  <StatusBadge status={po.status} />
                </Td>
                <Td align="right">{formatINR(po.grandTotal)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
