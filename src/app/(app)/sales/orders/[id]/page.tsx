import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, Fact, Facts, PageHeader } from "@/components/ui/card";
import { HistoryCard } from "@/components/ui/history";
import { StageTrack } from "@/components/ui/stage-track";
import { Sub, Table, Td, Th, TotalRow } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { SALES_FLOW } from "@/lib/flows";
import { formatDate, formatQty } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { getSalesOrder } from "@/modules/sales/queries";
import { availableActions, type SalesOrderAction } from "@/modules/sales/state";
import { getCurrentProfile, requirePagePermission } from "@/server/session";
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
  const { terms, tracksExpiry } = await getCurrentProfile();
  const { id } = await params;
  const data = await getSalesOrder(user.companyId, id);
  if (!data) notFound();
  const { order, lines, allocations, history } = data;

  /* Offer only the actions permitted by both the order status and the user's role. */
  const actions = availableActions(order.status).filter((a: SalesOrderAction) =>
    can(user.role, ACTION_PERMISSION[a]),
  );
  const intraState = order.placeOfSupply === data.warehouseState;

  return (
    <>
      <PageHeader
        back={{ href: "/sales/orders", label: "Sales orders" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.number} <StatusBadge status={order.status} />
          </span>
        }
        description={`${data.customerName ?? order.shipTo?.name ?? "Walk-in customer"}, ordered ${formatDate(order.orderDate)}`}
        actions={<OrderActions orderId={order.id} actions={actions} />}
      />
      <StageTrack flow={SALES_FLOW} status={order.status} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Items" />
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th align="right">Qty</Th>
                <Th align="right">Rate</Th>
                <Th align="right">
                  <Term id="gst" />
                </Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {lines.map(({ line, sku, name, hsn }) => {
                const allocs = allocations.filter((a) => a.orderLineId === line.id);
                return (
                  <tr key={line.id}>
                    <Td>
                      <span className="font-medium">{name}</span>
                      <Sub>
                        <span className="code">{sku}</span>, HSN {hsn}
                      </Sub>
                      {allocs.length > 0 && (
                        <ul className="bg-canvas mt-2 rounded px-3 py-2 text-xs leading-5">
                          <li className="text-muted">
                            {tracksExpiry ? (
                              <>
                                Pick from (<Term id="fefo">soonest expiry first</Term>)
                              </>
                            ) : (
                              `Pick from these ${terms.batches}`
                            )}
                          </li>
                          {allocs.map((a, i) => (
                            <li key={i}>
                              <span className="code font-medium">
                                {a.batchNo ?? `No ${terms.batch.toLowerCase()}`}
                              </span>
                              , {formatQty(a.qty)} units
                              {a.expiryDate && `, expires ${formatDate(a.expiryDate)}`}
                            </li>
                          ))}
                        </ul>
                      )}
                    </Td>
                    <Td align="right">{formatQty(line.qty)}</Td>
                    <Td align="right">{formatINR(line.unitPrice)}</Td>
                    <Td align="right">{line.gstRateBps / 100}%</Td>
                    <Td align="right">{formatINR(line.lineTotal)}</Td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <TotalRow span={4} label="Before tax" value={formatINR(order.subtotal)} />
              <TotalRow
                span={4}
                label={<Term id={intraState ? "cgstSgst" : "igst"} />}
                value={formatINR(order.taxTotal)}
              />
              <TotalRow span={4} strong label="Total" value={formatINR(order.grandTotal)} />
            </tfoot>
          </Table>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <Facts>
              <Fact label={<Term id="channel">Channel</Term>}>{data.channelName}</Fact>
              {order.externalRef && (
                <Fact label={<Term id="externalRef">Reference</Term>}>
                  <span className="code">{order.externalRef}</span>
                </Fact>
              )}
              {data.customerGstin && (
                <Fact label={<Term id="gstin" />}>
                  <span className="code">{data.customerGstin}</span>
                </Fact>
              )}
              <Fact label="Ships from">{data.warehouseName}</Fact>
              {order.shipTo && (
                <Fact label="Ships to">
                  {order.shipTo.line1}, {order.shipTo.city} {order.shipTo.pincode}
                </Fact>
              )}
              <Fact label={<Term id="placeOfSupply" />}>
                State {order.placeOfSupply}, {intraState ? "same as" : "different from"} the warehouse
              </Fact>
            </Facts>
          </Card>
          <HistoryCard entries={history} />
        </div>
      </div>
    </>
  );
}
