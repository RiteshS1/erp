import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { linkClass } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatDate, formatQty, formatRupees, plural } from "@/lib/format";
import {
  getDailySales,
  getDashboardKpis,
  getLowStock,
  getSalesByChannel,
  getWorkQueue,
} from "@/modules/dashboard/queries";
import { getCurrentCompany, requirePagePermission } from "@/server/session";
import { RoleCard } from "./role-card";
import { SalesChart } from "./sales-chart";
import { WorkQueue } from "./work-queue";

export const metadata: Metadata = { title: "Today" };

export default async function DashboardPage() {
  const user = await requirePagePermission("dashboard:view");
  const [company, kpis, queue, days, lowStock, channels] = await Promise.all([
    getCurrentCompany(),
    getDashboardKpis(user.companyId),
    getWorkQueue(user.companyId),
    getDailySales(user.companyId),
    getLowStock(user.companyId),
    getSalesByChannel(user.companyId),
  ]);
  const maxRevenue = Math.max(1, ...channels.map((c) => c.revenue));
  const change = kpis.revenuePrevious7d
    ? Math.round((kpis.revenue7d / kpis.revenuePrevious7d - 1) * 100)
    : null;

  return (
    <>
      <PageHeader title="Today" description={formatDate(new Date())} />

      <div className="mb-6">
        <RoleCard key={user.role} role={user.role} company={company.name} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WorkQueue queue={queue} role={user.role} />
        </div>
        <Card className="flex flex-col">
          <Figure
            label="Sales, last 7 days"
            value={formatRupees(kpis.revenue7d)}
            note={
              change === null
                ? plural(kpis.orders7d, "order")
                : `${Math.abs(change)}% ${change < 0 ? "less" : "more"} than the 7 days before`
            }
          />
          <Figure
            label={
              <>
                Inventory value (<Term id="atCost">at cost</Term>)
              </>
            }
            value={formatRupees(kpis.stockValue)}
            note={`${formatQty(kpis.units)} units across all warehouses`}
          />
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Sales per day" />
          <SalesChart days={days} />
        </Card>
        <Card>
          <CardHeader title="Sales by channel, last 30 days" />
          <ul className="flex flex-col gap-4 p-4">
            {channels.map((c) => (
              <li key={c.code}>
                <div className="flex justify-between gap-3">
                  <Link href={`/sales/orders?channel=${c.code}`} className="truncate hover:underline">
                    {c.name}
                  </Link>
                  <span className="tabular-nums">{formatRupees(c.revenue)}</span>
                </div>
                <div className="bg-sunken mt-1.5 h-1.5 rounded-r">
                  <div
                    className="bg-faint h-1.5 rounded-r"
                    style={{ width: `${(c.revenue / maxRevenue) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Running low at the distribution centres"
            action={
              <Link href="/inventory/stock?filter=low" className={linkClass}>
                See all {queue.lowStock}
              </Link>
            }
          />
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Warehouse</Th>
                <Th align="right">
                  <Term id="available" />
                </Th>
                <Th align="right">
                  <Term id="reorderPoint" />
                </Th>
              </tr>
            </thead>
            <tbody>
              {lowStock.length === 0 && (
                <EmptyRow colSpan={4}>Every product is above its reorder point.</EmptyRow>
              )}
              {lowStock.map((r) => (
                <Tr key={`${r.product_id}-${r.warehouse}`}>
                  <Td>
                    <Link href={`/inventory/stock?q=${r.sku}`} className={linkClass}>
                      {r.name}
                    </Link>
                    <Sub>
                      <span className="code">{r.sku}</span>
                    </Sub>
                  </Td>
                  <Td>{r.warehouse}</Td>
                  <Td align="right" className="text-bad font-semibold">
                    {formatQty(r.available)}
                  </Td>
                  <Td align="right">{formatQty(r.reorder_point)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}

function Figure({ label, value, note }: { label: ReactNode; value: string; note: string }) {
  return (
    <div className="border-line flex flex-1 flex-col justify-center border-b px-5 py-5 last:border-b-0">
      <div className="text-muted">{label}</div>
      <div className="mt-1 text-3xl font-semibold">{value}</div>
      <div className="text-muted mt-1 text-[13px]">{note}</div>
    </div>
  );
}
