import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatDate, humanize } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { parsePaging, textParam } from "@/lib/paging";
import { can } from "@/lib/rbac";
import { countSalesOrdersByStatus, listSalesOrders } from "@/modules/sales/queries";
import type { SalesOrderStatus } from "@/modules/sales/state";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Sales orders" };

const STATUSES: SalesOrderStatus[] = ["draft", "confirmed", "packed", "shipped", "delivered", "cancelled"];
const CHANNELS = [
  { value: "GT", label: "Distributors" },
  { value: "MT", label: "Supermarkets" },
  { value: "D2C", label: "Own website" },
  { value: "AMZ", label: "Amazon" },
  { value: "FLK", label: "Flipkart" },
  { value: "POS", label: "Own stores" },
];
const CHANNEL_LABEL = new Map(CHANNELS.map((c) => [c.value, c.label]));

export default async function SalesOrdersPage({ searchParams }: PageProps<"/sales/orders">) {
  const user = await requirePagePermission("sales:view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const channel = CHANNELS.find((c) => c.value === sp.channel)?.value;
  const q = textParam(sp.q);
  const [{ rows, total, page, pageSize }, counts] = await Promise.all([
    listSalesOrders(user.companyId, { status, channel, q, ...parsePaging(sp) }),
    countSalesOrdersByStatus(user.companyId),
  ]);
  /* Counts cover all orders and are hidden while a search is active. */
  const countOf = (s: SalesOrderStatus) => (q || channel ? undefined : (counts.get(s) ?? 0));

  return (
    <>
      <PageHeader
        title="Sales orders"
        guide="salesOrders"
        actions={
          can(user.role, "sales:create") && <ButtonLink href="/sales/orders/new">New order</ButtonLink>
        }
      />
      <Card>
        <FilterTabs
          basePath="/sales/orders"
          param="status"
          current={status}
          keep={{ channel, q, size: textParam(sp.size) }}
          options={[
            { label: "All" },
            ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: countOf(s) })),
          ]}
        />
        <FilterBar
          action="/sales/orders"
          q={q}
          placeholder="Search by order number or customer"
          keep={{ status, size: textParam(sp.size) }}
          selects={[{ name: "channel", label: "Channel", value: channel, options: CHANNELS }]}
        />
        <Table>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>
                <Term id="channel">Channel</Term>
              </Th>
              <Th>Ships from</Th>
              <Th>Ordered</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={7}>
                {status && !q && !channel
                  ? `No orders are ${humanize(status)} right now.`
                  : "No orders match. Clear a filter or search for part of the number."}
              </EmptyRow>
            )}
            {rows.map((o) => (
              <Tr key={o.id}>
                <Td>
                  <Link href={`/sales/orders/${o.id}`} className={`${linkClass} code`}>
                    {o.number}
                  </Link>
                  {o.externalRef && (
                    <Sub>
                      <span className="code">{o.externalRef}</span>
                    </Sub>
                  )}
                </Td>
                <Td>{o.customer}</Td>
                <Td>{CHANNEL_LABEL.get(o.channel) ?? o.channel}</Td>
                <Td className="code">{o.warehouse}</Td>
                <Td className="whitespace-nowrap">{formatDate(o.orderDate)}</Td>
                <Td>
                  <StatusBadge status={o.status} />
                </Td>
                <Td align="right">{formatINR(o.grandTotal)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          basePath="/sales/orders"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ status, channel, q }}
        />
      </Card>
    </>
  );
}
