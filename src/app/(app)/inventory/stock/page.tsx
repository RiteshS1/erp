import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatDate, formatQty, formatRupees, plural } from "@/lib/format";
import { idParam, parsePaging, textParam } from "@/lib/paging";
import { can } from "@/lib/rbac";
import { getStockOnHand, listWarehouses } from "@/modules/inventory/queries";
import { getCurrentProfile, requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Stock on hand" };

function daysUntil(iso: string) {
  return Math.round((new Date(`${iso}T00:00:00Z`).getTime() - Date.now()) / 86_400_000);
}

export default async function StockPage({ searchParams }: PageProps<"/inventory/stock">) {
  const user = await requirePagePermission("inventory:view");
  const { terms, tracksExpiry } = await getCurrentProfile();
  const sp = await searchParams;
  const q = textParam(sp.q);
  const warehouseId = idParam(sp.warehouse);
  const lowOnly = sp.filter === "low";
  const [warehouses, { rows, total, totalValue, page, pageSize }] = await Promise.all([
    listWarehouses(user.companyId),
    getStockOnHand(user.companyId, { q, warehouseId, lowOnly, ...parsePaging(sp) }),
  ]);

  return (
    <>
      <PageHeader
        title="Stock on hand"
        description={`Worth ${formatRupees(totalValue)} at cost`}
        guide="stock"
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
        <FilterTabs
          basePath="/inventory/stock"
          param="filter"
          current={lowOnly ? "low" : undefined}
          keep={{ q, warehouse: warehouseId, size: textParam(sp.size) }}
          options={[{ label: "All stock" }, { value: "low", label: "Below reorder point" }]}
        />
        <FilterBar
          action="/inventory/stock"
          q={q}
          keep={{ filter: lowOnly ? "low" : undefined, size: textParam(sp.size) }}
          selects={[
            {
              name: "warehouse",
              label: "Warehouse",
              value: warehouseId,
              options: warehouses.map((w) => ({ value: w.id, label: w.name })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Warehouse</Th>
              <Th align="right">
                <Term id="onHand" />
              </Th>
              <Th align="right">
                <Term id="reserved" />
              </Th>
              <Th align="right">
                <Term id="available" />
              </Th>
              {tracksExpiry && (
                <Th>
                  <Term id="fefo">Expires first</Term>
                </Th>
              )}
              <Th align="right">
                <Term id="atCost">Value</Term>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={tracksExpiry ? 7 : 6}>
                No stock matches. Clear a filter or check the spelling.
              </EmptyRow>
            )}
            {rows.map((r) => {
              const low =
                r.available < r.reorder_point &&
                r.warehouse_type !== "dark_store" &&
                r.warehouse_type !== "retail_store";
              const days = r.nearest_expiry ? daysUntil(r.nearest_expiry) : null;
              return (
                <Tr key={`${r.product_id}-${r.warehouse_id}`}>
                  <Td>
                    <span className="font-medium">{r.name}</span>
                    <Sub>
                      <span className="code">{r.sku}</span>,{" "}
                      {plural(r.batch_count, terms.batch.toLowerCase(), terms.batches)}
                    </Sub>
                  </Td>
                  <Td className="code">{r.warehouse}</Td>
                  <Td align="right">{formatQty(r.on_hand)}</Td>
                  <Td align="right" className="text-muted">
                    {formatQty(r.reserved)}
                  </Td>
                  <Td align="right" className={low ? "text-bad font-semibold" : "font-medium"}>
                    {formatQty(r.available)}
                  </Td>
                  {tracksExpiry && (
                    <Td className="whitespace-nowrap">
                      {days === null ? (
                        <span className="text-faint">Does not expire</span>
                      ) : (
                        <>
                          {formatDate(r.nearest_expiry)}{" "}
                          {days <= 60 && (
                            <Badge tone={days <= 30 ? "bad" : "warn"}>
                              {days < 0 ? "expired" : `${plural(days, "day")} left`}
                            </Badge>
                          )}
                        </>
                      )}
                    </Td>
                  )}
                  <Td align="right">{formatRupees(r.value)}</Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
        <Pagination
          basePath="/inventory/stock"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ filter: lowOnly ? "low" : undefined, q, warehouse: warehouseId }}
        />
      </Card>
    </>
  );
}
