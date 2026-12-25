import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { listAuditLog } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Audit log" };

const LINK: Record<string, string> = {
  sales_order: "/sales/orders/",
  stock_transfer: "/inventory/transfers/",
};

export default async function AuditPage() {
  await requirePagePermission("audit:view");
  const rows = await listAuditLog();
  return (
    <>
      <PageHeader title="Audit log" description="Who did what, and when. Latest 200 entries." />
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
              <tr key={r.id}>
                <Td className="text-muted text-xs whitespace-nowrap">
                  {r.at.toLocaleString("en-IN", { dateStyle: "short", timeStyle: "medium" })}
                </Td>
                <Td>
                  {r.actor ?? "system"}
                  {r.role && <div className="text-faint text-[11px]">{r.role.replace("_", " ")}</div>}
                </Td>
                <Td className="font-mono text-xs">{r.action}</Td>
                <Td>
                  {LINK[r.entityType] ? (
                    <Link className="text-brand hover:underline" href={`${LINK[r.entityType]}${r.entityId}`}>
                      {r.entityType.replace("_", " ")}
                    </Link>
                  ) : (
                    r.entityType.replace("_", " ")
                  )}
                </Td>
                <Td className="text-muted max-w-md truncate font-mono text-[11px]">
                  {r.data ? JSON.stringify(r.data) : ""}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
