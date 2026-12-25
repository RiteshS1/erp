import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { can } from "@/lib/rbac";
import { getStockOnHand, listWarehouses } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Stock on hand" };

function daysUntil(iso: string) {
  return Math.round((new Date(`${iso}T00:00:00Z`).getTime() - Date.now()) / 86_400_000);
}

export default async function StockPage({ searchParams }: PageProps<"/inventory/stock">) {
  const user = await requirePagePermission("inventory:view");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 50) : undefined;
  const warehouseId = typeof sp.warehouse === "string" && sp.warehouse ? sp.warehouse : undefined;
  const lowOnly = sp.filter === "low";
  const [warehouses, rows] = await Promise.all([
    listWarehouses(),
    getStockOnHand({ q, warehouseId, lowOnly }),
  ]);
  const totalValue = rows.reduce((a, r) => a + r.value, 0);

  return (
    <>
      <PageHeader
        title="Stock on hand"
        description={`${rows.length} product-location lines · ${formatINR(totalValue)} at cost`}
        actions={
          <>
            {can(user.role, "inventory:adjust") && (
              <ButtonLink href="/inventory/adjust" variant="secondary">
                Adjust stock
              </ButtonLink>
            )}
            {can(user.role, "inventory:transfer") && (
              <ButtonLink href="/inventory/transfers/new">New transfer</ButtonLink>
            )}
          </>
        }
      />
      <Card>
        <div className="border-line border-b px-3 py-2">
          <FilterTabs
            basePath="/inventory/stock"
            param="filter"
            current={lowOnly ? "low" : undefined}
            keep={{ q, warehouse: warehouseId }}
            options={[{ label: "All stock" }, { value: "low", label: "Below reorder point" }]}
          />
        </div>
        <FilterBar
          action="/inventory/stock"
          q={q}
          hidden={{ filter: lowOnly ? "low" : undefined }}
          selects={[
            {
              name: "warehouse",
              label: "Warehouse",
              value: warehouseId,
              options: warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>SKU</Th>
              <Th>Product</Th>
              <Th>Warehouse</Th>
              <Th align="right">On hand</Th>
              <Th align="right">Reserved</Th>
              <Th align="right">Available</Th>
              <Th>Nearest expiry</Th>
              <Th align="right">Value</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow colSpan={8}>No stock matches these filters.</EmptyRow>}
            {rows.map((r) => {
              const low =
                r.available < r.reorder_point &&
                r.warehouse_type !== "dark_store" &&
                r.warehouse_type !== "retail_store";
              const days = r.nearest_expiry ? daysUntil(r.nearest_expiry) : null;
              return (
                <tr key={`${r.product_id}-${r.warehouse_id}`} className="hover:bg-sunken/50">
                  <Td className="font-mono text-xs">{r.sku}</Td>
                  <Td>
                    {r.name}
                    <div className="text-faint text-[11px]">
                      {r.category} · {r.batch_count} batch{r.batch_count === 1 ? "" : "es"}
                    </div>
                  </Td>
                  <Td className="text-muted">{r.warehouse}</Td>
                  <Td align="right">{r.on_hand.toLocaleString("en-IN")}</Td>
                  <Td align="right" className="text-muted">
                    {r.reserved.toLocaleString("en-IN")}
                  </Td>
                  <Td align="right" className={low ? "text-bad font-semibold" : "font-medium"}>
                    {r.available.toLocaleString("en-IN")}
                  </Td>
                  <Td>
                    {r.nearest_expiry ? (
                      <Badge tone={days! <= 30 ? "bad" : days! <= 60 ? "warn" : "neutral"}>
                        {r.nearest_expiry} · {days}d
                      </Badge>
                    ) : (
                      <span className="text-faint">—</span>
                    )}
                  </Td>
                  <Td align="right">{formatINR(r.value)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
