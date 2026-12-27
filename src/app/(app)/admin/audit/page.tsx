import type { Metadata } from "next";
import Link from "next/link";
import { linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime, humanize } from "@/lib/format";
import { parsePaging, textParam } from "@/lib/paging";
import { ROLE_LABEL } from "@/lib/rbac";
import { listAuditLog } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Audit log" };

const LINK: Record<string, string> = {
  sales_order: "/sales/orders/",
  stock_transfer: "/inventory/transfers/",
  purchase_order: "/purchasing/orders/",
};

const RECORDS = ["sales_order", "purchase_order", "stock_transfer", "product", "company"];

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const user = await requirePagePermission("audit:view");
  const sp = await searchParams;
  const q = textParam(sp.q);
  const record = RECORDS.find((r) => r === sp.record);
  const { rows, total, page, pageSize } = await listAuditLog(user.companyId, {
    q,
    record,
    ...parsePaging(sp),
  });
  return (
    <>
      <PageHeader title="Audit log" guide="audit" />
      <Card>
        <FilterBar
          action="/admin/audit"
          q={q}
          placeholder="Search by person or action"
          keep={{ size: textParam(sp.size) }}
          selects={[
            {
              name: "record",
              label: "Record",
              value: record,
              options: RECORDS.map((r) => ({ value: r, label: humanize(r) })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Who</Th>
              <Th>Action</Th>
              <Th>Record</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={5}>No activity matches. Clear a filter to see more.</EmptyRow>
            )}
            {rows.map((r) => (
              <Tr key={r.id}>
                <Td className="whitespace-nowrap">{formatDateTime(r.at)}</Td>
                <Td>
                  {r.actor ?? "The system"}
                  {r.role && <Sub>{ROLE_LABEL[r.role]}</Sub>}
                </Td>
                <Td>{humanize(r.action.split(".").at(-1) ?? r.action)}</Td>
                <Td>
                  {LINK[r.entityType] ? (
                    <Link className={linkClass} href={`${LINK[r.entityType]}${r.entityId}`}>
                      {humanize(r.entityType)}
                    </Link>
                  ) : (
                    humanize(r.entityType)
                  )}
                </Td>
                <Td className="text-muted code max-w-md truncate text-xs">
                  {r.data ? JSON.stringify(r.data) : ""}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          basePath="/admin/audit"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ q, record }}
        />
      </Card>
    </>
  );
}
