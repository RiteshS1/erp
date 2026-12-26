import type { Metadata } from "next";
import Link from "next/link";
import { linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime, humanize } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/rbac";
import { listAuditLog } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Audit log" };

const LINK: Record<string, string> = {
  sales_order: "/sales/orders/",
  stock_transfer: "/inventory/transfers/",
  purchase_order: "/purchasing/orders/",
};

export default async function AuditPage() {
  const user = await requirePagePermission("audit:view");
  const rows = await listAuditLog(user.companyId);
  return (
    <>
      <PageHeader title="Audit log" description="The latest 200 entries" guide="audit" />
      <Card>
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
            {rows.length === 0 && <EmptyRow colSpan={5}>No activity yet.</EmptyRow>}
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
      </Card>
    </>
  );
}
