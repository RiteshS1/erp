import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs, Pagination } from "@/components/ui/filter-tabs";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { listSalesOrders } from "@/modules/sales/queries";
import type { SalesOrderStatus } from "@/modules/sales/state";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Sales orders" };

const STATUSES: SalesOrderStatus[] = ["draft", "confirmed", "packed", "shipped", "delivered", "cancelled"];
const CHANNELS = ["GT", "MT", "D2C", "AMZ", "FLK", "POS"];

export default async function SalesOrdersPage({ searchParams }: PageProps<"/sales/orders">) {
  const user = await requirePagePermission("sales:view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const channel = CHANNELS.find((c) => c === sp.channel);
  const page = Number(sp.page) || 1;
  const { rows, total, pageSize } = await listSalesOrders({ status, channel, page });

  return (
    <>
      <PageHeader
        title="Sales orders"
        description="Every channel — distributors, supermarkets, website, marketplaces and stores — in one queue."
        actions={
          can(user.role, "sales:create") && <ButtonLink href="/sales/orders/new">New order</ButtonLink>
        }
      />
      <Card>
        <div className="border-line flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5">
          <FilterTabs
            basePath="/sales/orders"
            param="status"
            current={status}
            keep={{ channel }}
            options={[
              { label: "All" },
              ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })),
            ]}
          />
          <FilterTabs
            basePath="/sales/orders"
            param="channel"
            current={channel}
            keep={{ status }}
            options={[{ label: "All channels" }, ...CHANNELS.map((c) => ({ value: c, label: c }))]}
          />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Date</Th>
              <Th>Channel</Th>
              <Th>Customer</Th>
              <Th>Warehouse</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow colSpan={7}>No orders match these filters.</EmptyRow>}
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-sunken/50">
                <Td>
                  <Link href={`/sales/orders/${o.id}`} className="text-brand font-medium hover:underline">
                    {o.number}
                  </Link>
                  {o.externalRef && <div className="text-faint font-mono text-[11px]">{o.externalRef}</div>}
                </Td>
                <Td className="text-muted">{o.orderDate}</Td>
                <Td>{o.channel}</Td>
                <Td>{o.customer}</Td>
                <Td className="text-muted">{o.warehouse}</Td>
                <Td>
                  <StatusBadge status={o.status} />
                </Td>
                <Td align="right">{formatINR(o.grandTotal)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          basePath="/sales/orders"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ status, channel }}
        />
      </Card>
    </>
  );
}
