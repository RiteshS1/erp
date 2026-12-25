import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { can } from "@/lib/rbac";
import { listTransfers } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Transfers" };

export default async function TransfersPage() {
  const user = await requirePagePermission("inventory:view");
  const rows = await listTransfers();
  return (
    <>
      <PageHeader
        title="Stock transfers"
        description="Replenish regional DCs, dark stores and shops from the central DC."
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
              <Th>Route</Th>
              <Th>Status</Th>
              <Th align="right">Lines</Th>
              <Th align="right">Units</Th>
              <Th>Created</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow colSpan={6}>No transfers yet.</EmptyRow>}
            {rows.map((t) => (
              <tr key={t.id} className="hover:bg-sunken/50">
                <Td>
                  <Link
                    href={`/inventory/transfers/${t.id}`}
                    className="text-brand font-medium hover:underline"
                  >
                    {t.number}
                  </Link>
                </Td>
                <Td>
                  {t.from_wh} → {t.to_wh}
                </Td>
                <Td>
                  <StatusBadge status={t.status} />
                </Td>
                <Td align="right">{t.lines}</Td>
                <Td align="right">{t.units.toLocaleString("en-IN")}</Td>
                <Td className="text-muted text-xs">
                  {new Date(t.created_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
