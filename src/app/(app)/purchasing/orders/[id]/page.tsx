import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { can, PO_APPROVAL_THRESHOLD_MINOR } from "@/lib/rbac";
import { getPurchaseOrder } from "@/modules/purchasing/queries";
import { canPo, poActions } from "@/modules/purchasing/state";
import { requirePagePermission } from "@/server/session";
import { PoActions, ReceiveForm } from "./po-actions";

export default async function PurchaseOrderPage({ params }: PageProps<"/purchasing/orders/[id]">) {
  const user = await requirePagePermission("purchasing:view");
  const { id } = await params;
  const data = await getPurchaseOrder(id);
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
        title={
          <span className="flex items-center gap-3">
            {po.number} <StatusBadge status={po.status} />
          </span>
        }
        description={`${data.supplier} → ${data.warehouse}${po.expectedDate ? ` · expected ${po.expectedDate}` : ""}`}
        actions={<PoActions poId={po.id} actions={actions} />}
      />

      {po.status === "pending_approval" && (
        <p className="border-warn/30 bg-warn-soft text-warn mb-4 rounded-md border px-3 py-2 text-sm">
          Value is at or above {formatINR(PO_APPROVAL_THRESHOLD_MINOR)}: needs approval from finance or ops,
          and not from {data.createdByName ?? "the buyer"}, who raised it.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader title="Lines" />
            <Table>
              <thead>
                <tr>
                  <Th>SKU</Th>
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
                    <Td className="font-mono text-xs">{sku}</Td>
                    <Td>{name}</Td>
                    <Td align="right">{line.qtyOrdered.toLocaleString("en-IN")}</Td>
                    <Td
                      align="right"
                      className={
                        line.qtyReceived >= line.qtyOrdered
                          ? "text-ok"
                          : line.qtyReceived > 0
                            ? "text-warn"
                            : "text-muted"
                      }
                    >
                      {line.qtyReceived.toLocaleString("en-IN")}
                    </Td>
                    <Td align="right">{formatINR(line.unitCost)}</Td>
                    <Td align="right">{formatINR(line.lineTotal)}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <Td colSpan={5} align="right" className="text-muted">
                    Taxable value
                  </Td>
                  <Td align="right">{formatINR(po.subtotal)}</Td>
                </tr>
                <tr>
                  <Td colSpan={5} align="right" className="text-muted">
                    {intra ? "CGST + SGST (input)" : "IGST (input)"}
                  </Td>
                  <Td align="right">{formatINR(po.taxTotal)}</Td>
                </tr>
                <tr>
                  <Td colSpan={5} align="right" className="font-semibold">
                    Grand total
                  </Td>
                  <Td align="right" className="font-semibold">
                    {formatINR(po.grandTotal)}
                  </Td>
                </tr>
              </tfoot>
            </Table>
          </Card>

          {canReceive && (
            <ReceiveForm
              poId={po.id}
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
                    <Th>GRN</Th>
                    <Th>SKU</Th>
                    <Th>Batch</Th>
                    <Th>Expiry</Th>
                    <Th align="right">Qty</Th>
                    <Th>Received by</Th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r, i) => (
                    <tr key={i}>
                      <Td className="font-medium">{r.number}</Td>
                      <Td className="font-mono text-xs">{r.sku}</Td>
                      <Td className="font-mono text-xs">{r.batchNo ?? "—"}</Td>
                      <Td className="text-muted">{r.expiry ?? "—"}</Td>
                      <Td align="right">{r.qty}</Td>
                      <Td className="text-muted">{r.by}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Details" />
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2 p-4 text-sm">
              <dt className="text-muted">Supplier GSTIN</dt>
              <dd className="col-span-2 font-mono text-xs">{data.supplierGstin ?? "—"}</dd>
              <dt className="text-muted">Raised by</dt>
              <dd className="col-span-2">{data.createdByName ?? "—"}</dd>
              <dt className="text-muted">Approved</dt>
              <dd className="col-span-2">
                {po.approvedAt ? (data.approvedByName ?? "auto (below threshold)") : "—"}
              </dd>
            </dl>
          </Card>
          <Card>
            <CardHeader title="History" />
            <ol className="flex flex-col gap-2.5 p-4 text-sm">
              {history.map((h, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span>
                    <span className="font-medium">{h.action.split(".")[1].replace("_", " ")}</span>{" "}
                    <span className="text-muted">by {h.actor ?? "system"}</span>
                  </span>
                  <time className="text-faint text-xs">
                    {h.at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
