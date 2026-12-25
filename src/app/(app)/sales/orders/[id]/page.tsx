import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { getSalesOrder } from "@/modules/sales/queries";
import { availableActions, type SalesOrderAction } from "@/modules/sales/state";
import { requirePagePermission } from "@/server/session";
import { OrderActions } from "./order-actions";

const ACTION_PERMISSION = {
  confirm: "sales:create",
  cancel: "sales:create",
  pack: "sales:fulfil",
  ship: "sales:fulfil",
  deliver: "sales:fulfil",
} as const;

export default async function SalesOrderPage({ params }: PageProps<"/sales/orders/[id]">) {
  const user = await requirePagePermission("sales:view");
  const { id } = await params;
  const data = await getSalesOrder(id);
  if (!data) notFound();
  const { order, lines, allocations, history } = data;

  // UI shows only what the state machine AND the user's role allow. The server re-checks both.
  const actions = availableActions(order.status).filter((a: SalesOrderAction) =>
    can(user.role, ACTION_PERMISSION[a]),
  );
  const intraState = order.placeOfSupply === data.warehouseState;

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {order.number} <StatusBadge status={order.status} />
          </span>
        }
        description={`${data.channelName}${order.externalRef ? ` · ref ${order.externalRef}` : ""} · ordered ${order.orderDate}`}
        actions={<OrderActions orderId={order.id} actions={actions} />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Lines" />
          <Table>
            <thead>
              <tr>
                <Th>SKU</Th>
                <Th>Product</Th>
                <Th align="right">Qty</Th>
                <Th align="right">Rate</Th>
                <Th align="right">GST</Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {lines.map(({ line, sku, name, hsn }) => {
                const allocs = allocations.filter((a) => a.orderLineId === line.id);
                return (
                  <tr key={line.id}>
                    <Td className="font-mono text-xs">{sku}</Td>
                    <Td>
                      {name}
                      <div className="text-faint text-[11px]">HSN {hsn}</div>
                      {allocs.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {allocs.map((a, i) => (
                            <span key={i} className="bg-sunken text-muted rounded px-1.5 py-0.5 text-[11px]">
                              {a.batchNo ?? "—"} · {a.qty} · exp {a.expiryDate ?? "n/a"}
                            </span>
                          ))}
                        </div>
                      )}
                    </Td>
                    <Td align="right">{line.qty.toLocaleString("en-IN")}</Td>
                    <Td align="right">{formatINR(line.unitPrice)}</Td>
                    <Td align="right">{line.gstRateBps / 100}%</Td>
                    <Td align="right">{formatINR(line.lineTotal)}</Td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <Td colSpan={5} align="right" className="text-muted">
                  Taxable value
                </Td>
                <Td align="right">{formatINR(order.subtotal)}</Td>
              </tr>
              <tr>
                <Td colSpan={5} align="right" className="text-muted">
                  {intraState ? "CGST + SGST" : "IGST"}
                </Td>
                <Td align="right">{formatINR(order.taxTotal)}</Td>
              </tr>
              <tr>
                <Td colSpan={5} align="right" className="font-semibold">
                  Grand total
                </Td>
                <Td align="right" className="font-semibold">
                  {formatINR(order.grandTotal)}
                </Td>
              </tr>
            </tfoot>
          </Table>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Details" />
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2 p-4 text-sm">
              <dt className="text-muted">Customer</dt>
              <dd className="col-span-2">{data.customerName ?? order.shipTo?.name ?? "—"}</dd>
              {data.customerGstin && (
                <>
                  <dt className="text-muted">GSTIN</dt>
                  <dd className="col-span-2 font-mono text-xs">{data.customerGstin}</dd>
                </>
              )}
              <dt className="text-muted">Fulfil from</dt>
              <dd className="col-span-2">{data.warehouseName}</dd>
              <dt className="text-muted">Place of supply</dt>
              <dd className="col-span-2">
                State {order.placeOfSupply} ({intraState ? "intra-state" : "inter-state"})
              </dd>
              {order.shipTo && (
                <>
                  <dt className="text-muted">Ship to</dt>
                  <dd className="col-span-2">
                    {order.shipTo.line1}, {order.shipTo.city} {order.shipTo.pincode}
                  </dd>
                </>
              )}
            </dl>
          </Card>
          <Card>
            <CardHeader title="History" />
            <ol className="flex flex-col gap-2.5 p-4 text-sm">
              {history.map((h, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span>
                    <span className="font-medium">{h.action.split(".")[1]}</span>{" "}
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
