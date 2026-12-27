import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime, formatQty, humanize } from "@/lib/format";
import { parsePaging, textParam } from "@/lib/paging";
import { can } from "@/lib/rbac";
import { listTransfers } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Transfers" };

const STATUSES = ["draft", "in_transit", "received", "cancelled"];

export default async function TransfersPage({ searchParams }: PageProps<"/inventory/transfers">) {
  const user = await requirePagePermission("inventory:view");
  const sp = await searchParams;
  const q = textParam(sp.q);
  const status = STATUSES.find((s) => s === sp.status);
  const { rows, total, page, pageSize } = await listTransfers(user.companyId, {
    q,
    status,
    ...parsePaging(sp),
  });
  return (
    <>
      <PageHeader
        title="Stock transfers"
        guide="transfers"
        actions={
          can(user.role, "inventory:transfer") && (
            <ButtonLink href="/inventory/transfers/new">New transfer</ButtonLink>
          )
        }
      />
      <Card>
        <FilterBar
          action="/inventory/transfers"
          q={q}
          placeholder="Search by transfer number"
          keep={{ size: textParam(sp.size) }}
          selects={[
            {
              name: "status",
              label: "Status",
              value: status,
              options: STATUSES.map((s) => ({ value: s, label: humanize(s) })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>Transfer</Th>
              <Th>From</Th>
              <Th>To</Th>
              <Th>Status</Th>
              <Th align="right">Products</Th>
              <Th align="right">Units</Th>
              <Th>Created</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={7}>
                {q || status
                  ? "No transfers match. Clear a filter to see more."
                  : "No transfers yet. Create one to move stock between warehouses."}
              </EmptyRow>
            )}
            {rows.map((t) => (
              <Tr key={t.id}>
                <Td>
                  <Link href={`/inventory/transfers/${t.id}`} className={`${linkClass} code`}>
                    {t.number}
                  </Link>
                </Td>
                <Td className="code">{t.from_wh}</Td>
                <Td className="code">{t.to_wh}</Td>
                <Td>
                  <StatusBadge status={t.status} />
                </Td>
                <Td align="right">{t.lines}</Td>
                <Td align="right">{formatQty(t.units)}</Td>
                <Td className="whitespace-nowrap">{formatDateTime(t.created_at)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          basePath="/inventory/transfers"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ q, status }}
        />
      </Card>
    </>
  );
}
