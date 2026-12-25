import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardHeader, PageHeader, Stat } from "@/components/ui/card";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { getDashboardKpis, getLowStock, getSalesByChannel } from "@/modules/dashboard/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePagePermission("dashboard:view");
  const [kpis, lowStock, channels] = await Promise.all([
    getDashboardKpis(),
    getLowStock(),
    getSalesByChannel(),
  ]);
  const maxRevenue = Math.max(1, ...channels.map((c) => c.revenue));

  return (
    <>
      <PageHeader
        title={`Good day, ${user.name.split(" ")[0]}`}
        description="Operations at a glance across every channel and warehouse."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Revenue · last 7 days"
          value={formatINR(kpis.revenue7d)}
          hint={`${kpis.orders7d} orders`}
        />
        <Stat label="Open orders to fulfil" value={kpis.openOrders} hint="confirmed or packed" />
        <Stat
          label="Inventory value (at cost)"
          value={formatINR(kpis.stockValue)}
          hint={`${kpis.unitsOnHand.toLocaleString("en-IN")} units`}
        />
        <Stat
          label="Needs attention"
          value={kpis.pendingApprovals + lowStock.length}
          hint={`${kpis.pendingApprovals} PO approvals · ${lowStock.length} low-stock lines · ${kpis.nearExpiryUnits.toLocaleString("en-IN")} units expiring ≤30d`}
          tone={kpis.pendingApprovals + lowStock.length > 0 ? "warn" : undefined}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title="Sales by channel · last 30 days" />
          <ul className="flex flex-col gap-3 p-4">
            {channels.map((c) => (
              <li key={c.code}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{c.name}</span>
                  <span className="text-muted tabular-nums">
                    {formatINR(c.revenue)} · {c.orders}
                  </span>
                </div>
                <div className="bg-sunken h-2 rounded-full">
                  <div
                    className="bg-brand h-2 rounded-full"
                    style={{ width: `${(c.revenue / maxRevenue) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader
            title="Low stock at distribution centres"
            action={
              <Link
                href="/inventory/stock?filter=low"
                className="text-brand text-xs font-medium hover:underline"
              >
                View all
              </Link>
            }
          />
          <Table>
            <thead>
              <tr>
                <Th>SKU</Th>
                <Th>Product</Th>
                <Th>Warehouse</Th>
                <Th align="right">Available</Th>
                <Th align="right">Reorder point</Th>
              </tr>
            </thead>
            <tbody>
              {lowStock.length === 0 && (
                <EmptyRow colSpan={5}>All distribution centres are above reorder point.</EmptyRow>
              )}
              {lowStock.map((r) => (
                <tr key={`${r.product_id}-${r.warehouse}`}>
                  <Td className="font-mono text-xs">{r.sku}</Td>
                  <Td>{r.name}</Td>
                  <Td className="text-muted">{r.warehouse}</Td>
                  <Td align="right" className="text-bad font-medium">
                    {r.available.toLocaleString("en-IN")}
                  </Td>
                  <Td align="right">{r.reorder_point.toLocaleString("en-IN")}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
