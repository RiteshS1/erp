import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyRow, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime, formatQty } from "@/lib/format";
import { can } from "@/lib/rbac";
import { listTransfers } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Transfers" };

export default async function TransfersPage() {
  const user = await requirePagePermission("inventory:view");
  const rows = await listTransfers(user.companyId);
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
              <EmptyRow colSpan={7}>No transfers yet. Create one to move stock between warehouses.</EmptyRow>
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
      </Card>
    </>
  );
}
