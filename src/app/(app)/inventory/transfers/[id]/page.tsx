import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, Fact, Facts, PageHeader } from "@/components/ui/card";
import { StageTrack } from "@/components/ui/stage-track";
import { Sub, Table, Td, Th } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { TRANSFER_FLOW } from "@/lib/flows";
import { formatDate, formatDateTime, formatQty } from "@/lib/format";
import { can } from "@/lib/rbac";
import { getTransfer } from "@/modules/inventory/queries";
import { getCurrentProfile, requirePagePermission } from "@/server/session";
import { TransferActions } from "./transfer-actions";

export default async function TransferPage({ params }: PageProps<"/inventory/transfers/[id]">) {
  const user = await requirePagePermission("inventory:view");
  const { terms, tracksExpiry } = await getCurrentProfile();
  const { id } = await params;
  const t = await getTransfer(user.companyId, id);
  if (!t) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/inventory/transfers", label: "Transfers" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {t.number} <StatusBadge status={t.status} />
          </span>
        }
        description={`From ${t.from_wh} to ${t.to_wh}`}
        actions={can(user.role, "inventory:transfer") && <TransferActions id={t.id} status={t.status} />}
      />
      <StageTrack flow={TRANSFER_FLOW} status={t.status} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t.status === "draft" ? "Planned items" : `Dispatched ${terms.batches}`} />
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>
                  <Term id="batch">{terms.batch}</Term>
                </Th>
                {tracksExpiry && <Th>Expiry</Th>}
                <Th align="right">Qty</Th>
              </tr>
            </thead>
            <tbody>
              {t.lines.map((l) => (
                <tr key={l.id}>
                  <Td>
                    <span className="font-medium">{l.name}</span>
                    <Sub>
                      <span className="code">{l.sku}</span>
                    </Sub>
                  </Td>
                  <Td className="code">{l.batchNo ?? (t.status === "draft" ? "At dispatch" : "None")}</Td>
                  {tracksExpiry && (
                    <Td className="whitespace-nowrap">
                      {formatDate(l.expiry, t.status === "draft" ? "At dispatch" : "None")}
                    </Td>
                  )}
                  <Td align="right">{formatQty(l.qty)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Dates" />
          <Facts>
            <Fact label="Created">{formatDateTime(t.created_at)}</Fact>
            <Fact label="Dispatched">{formatDateTime(t.dispatched_at)}</Fact>
            <Fact label="Received">{formatDateTime(t.received_at)}</Fact>
          </Facts>
        </Card>
      </div>
    </>
  );
}
