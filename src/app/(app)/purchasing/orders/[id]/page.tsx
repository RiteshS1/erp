import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, Fact, Facts, PageHeader } from "@/components/ui/card";
import { HistoryCard } from "@/components/ui/history";
import { StageTrack } from "@/components/ui/stage-track";
import { Sub, Table, Td, Th, TotalRow } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { PURCHASE_FLOW } from "@/lib/flows";
import { formatDate, formatQty } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { getPurchaseOrder } from "@/modules/purchasing/queries";
import { canPo, poActions } from "@/modules/purchasing/state";
import { getCurrentProfile, requirePagePermission } from "@/server/session";
import { PoActions, ReceiveForm } from "./po-actions";

export default async function PurchaseOrderPage({ params }: PageProps<"/purchasing/orders/[id]">) {
  const user = await requirePagePermission("purchasing:view");
  const { terms, tracksExpiry } = await getCurrentProfile();
  const { id } = await params;
  const data = await getPurchaseOrder(user.companyId, id);
  if (!data) notFound();
  const { po, lines, receipts, history } = data;

  const actions = poActions(po.status).filter((a): a is "submit" | "approve" | "reject" | "cancel" => {
    if (a === "receive") return false;
    if (a === "approve" || a === "reject")
      return can(user.role, "purchasing:approve") && po.createdBy !== user.id;
    return can(user.role, "purchasing:create");
  });
  const canReceive = canPo(po.status, "receive") && can(user.role, "purchasing:receive");
  const intra = data.supplierState === data.warehouseState;

  return (
    <>
      <PageHeader
        back={{ href: "/purchasing/orders", label: "Purchase orders" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {po.number} <StatusBadge status={po.status} />
          </span>
        }
        description={`From ${data.supplier}, for ${data.warehouse}`}
        actions={<PoActions poId={po.id} actions={actions} />}
      />
      <StageTrack flow={PURCHASE_FLOW} status={po.status} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader title="Items" />
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th align="right">Ordered</Th>
                  <Th align="right">Received</Th>
                  <Th align="right">Unit cost</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {lines.map(({ line, sku, name }) => (
                  <tr key={line.id}>
                    <Td>
                      <span className="font-medium">{name}</span>
                      <Sub>
                        <span className="code">{sku}</span>
                      </Sub>
                    </Td>
                    <Td align="right">{formatQty(line.qtyOrdered)}</Td>
                    <Td
                      align="right"
                      className={line.qtyReceived >= line.qtyOrdered ? "text-ok font-medium" : undefined}
                    >
                      {formatQty(line.qtyReceived)}
                    </Td>
                    <Td align="right">{formatINR(line.unitCost)}</Td>
                    <Td align="right">{formatINR(line.lineTotal)}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <TotalRow span={4} label="Before tax" value={formatINR(po.subtotal)} />
                <TotalRow
                  span={4}
                  label={<Term id={intra ? "cgstSgst" : "igst"} />}
                  value={formatINR(po.taxTotal)}
                />
                <TotalRow span={4} strong label="Total" value={formatINR(po.grandTotal)} />
              </tfoot>
            </Table>
          </Card>

          {canReceive && (
            <ReceiveForm
              poId={po.id}
              batchLabel={terms.batch}
              tracksExpiry={tracksExpiry}
              lines={lines
                .filter(({ line }) => line.qtyReceived < line.qtyOrdered)
                .map(({ line, sku, name, shelfLifeDays, isBatchTracked }) => ({
                  id: line.id,
                  sku,
                  name,
                  outstanding: line.qtyOrdered - line.qtyReceived,
                  needsExpiry: !!shelfLifeDays,
                  needsBatch: isBatchTracked,
                }))}
            />
          )}

          {receipts.length > 0 && (
            <Card>
              <CardHeader title="Goods receipts" />
              <Table>
                <thead>
                  <tr>
                    <Th>
                      <Term id="grn" />
                    </Th>
                    <Th>SKU</Th>
                    <Th>{terms.batch}</Th>
                    {tracksExpiry && <Th>Expiry</Th>}
                    <Th align="right">Qty</Th>
                    <Th>Received by</Th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r, i) => (
                    <tr key={i}>
                      <Td className="code font-medium">{r.number}</Td>
                      <Td className="code">{r.sku}</Td>
                      <Td className="code">{r.batchNo ?? "None"}</Td>
                      {tracksExpiry && <Td className="whitespace-nowrap">{formatDate(r.expiry, "None")}</Td>}
                      <Td align="right">{formatQty(r.qty)}</Td>
                      <Td>{r.by}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <Facts>
              <Fact label={<Term id="gstin">Supplier GSTIN</Term>}>
                <span className="code">{data.supplierGstin ?? "Not registered"}</span>
              </Fact>
              <Fact label="Expected">{formatDate(po.expectedDate)}</Fact>
              <Fact label="Raised by">{data.createdByName ?? "Unknown"}</Fact>
              <Fact label={<Term id="approval">Approval</Term>}>
                {po.approvedAt
                  ? data.approvedByName
                    ? `By ${data.approvedByName}`
                    : "Automatic, below the limit"
                  : "Not yet"}
              </Fact>
            </Facts>
          </Card>
          <HistoryCard entries={history} />
        </div>
      </div>
    </>
  );
}
