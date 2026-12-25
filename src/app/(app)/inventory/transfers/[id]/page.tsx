import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { can } from "@/lib/rbac";
import { getTransfer } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";
import { TransferActions } from "./transfer-actions";

const fmt = (d: Date | null) =>
  d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default async function TransferPage({ params }: PageProps<"/inventory/transfers/[id]">) {
  const user = await requirePagePermission("inventory:view");
  const { id } = await params;
  const t = await getTransfer(id);
  if (!t) notFound();

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {t.number} <StatusBadge status={t.status} />
          </span>
        }
        description={`${t.from_wh} → ${t.to_wh}`}
        actions={can(user.role, "inventory:transfer") && <TransferActions id={t.id} status={t.status} />}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t.status === "draft" ? "Planned lines (batches chosen at dispatch)" : "Dispatched batches"}
          />
          <Table>
            <thead>
              <tr>
                <Th>SKU</Th>
                <Th>Product</Th>
                <Th>Batch</Th>
                <Th>Expiry</Th>
                <Th align="right">Qty</Th>
              </tr>
            </thead>
            <tbody>
              {t.lines.map((l) => (
                <tr key={l.id}>
                  <Td className="font-mono text-xs">{l.sku}</Td>
                  <Td>{l.name}</Td>
                  <Td className="font-mono text-xs">{l.batchNo ?? "—"}</Td>
                  <Td className="text-muted">{l.expiry ?? "—"}</Td>
                  <Td align="right">{l.qty.toLocaleString("en-IN")}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Timeline" />
          <dl className="grid grid-cols-2 gap-y-2 p-4 text-sm">
            <dt className="text-muted">Created</dt>
            <dd>{fmt(t.created_at)}</dd>
            <dt className="text-muted">Dispatched</dt>
            <dd>{fmt(t.dispatched_at)}</dd>
            <dt className="text-muted">Received</dt>
            <dd>{fmt(t.received_at)}</dd>
          </dl>
          {t.status === "in_transit" && (
            <p className="bg-brand-soft text-brand-ink mx-4 mb-4 rounded-md px-3 py-2 text-xs">
              In transit: this stock has left the source and is not yet available at the destination.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
