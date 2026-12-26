import type { Metadata } from "next";
import { Badge, type Tone } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Pagination } from "@/components/ui/filter-tabs";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatDateTime, formatQty, humanize } from "@/lib/format";
import { listMovements, listWarehouses } from "@/modules/inventory/queries";
import { getCurrentProfile, requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Stock ledger" };

const TYPES = ["receipt", "issue", "transfer_out", "transfer_in", "adjustment", "return"];
const TONE: Record<string, Tone> = {
  transfer_out: "info",
  transfer_in: "info",
  adjustment: "warn",
};

export default async function MovementsPage({ searchParams }: PageProps<"/inventory/movements">) {
  const user = await requirePagePermission("inventory:view");
  const { terms } = await getCurrentProfile();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 50) : undefined;
  const warehouseId = typeof sp.warehouse === "string" && sp.warehouse ? sp.warehouse : undefined;
  const type = TYPES.find((t) => t === sp.type);
  const page = Number(sp.page) || 1;
  const [warehouses, { rows, total, pageSize }] = await Promise.all([
    listWarehouses(user.companyId),
    listMovements(user.companyId, { q, warehouseId, type, page }),
  ]);

  return (
    <>
      <PageHeader title="Stock ledger" guide="movements" />
      <Card>
        <FilterBar
          action="/inventory/movements"
          q={q}
          selects={[
            {
              name: "warehouse",
              label: "Warehouse",
              value: warehouseId,
              options: warehouses.map((w) => ({ value: w.id, label: w.code })),
            },
            {
              name: "type",
              label: "Type",
              value: type,
              options: TYPES.map((t) => ({ value: t, label: humanize(t) })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Type</Th>
              <Th>Product</Th>
              <Th>Warehouse</Th>
              <Th>
                <Term id="batch">{terms.batch}</Term>
              </Th>
              <Th align="right">Units</Th>
              <Th>Because of</Th>
              <Th>By</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <EmptyRow colSpan={8}>No stock movements match. Clear a filter to see more.</EmptyRow>
            )}
            {rows.map((m) => (
              <Tr key={m.id}>
                <Td className="whitespace-nowrap">{formatDateTime(m.at)}</Td>
                <Td>
                  <Badge tone={TONE[m.type]}>{humanize(m.type)}</Badge>
                </Td>
                <Td>
                  {m.product}
                  <Sub>
                    <span className="code">{m.sku}</span>
                  </Sub>
                </Td>
                <Td className="code">{m.warehouse}</Td>
                <Td className="code">{m.batchNo ?? "None"}</Td>
                <Td align="right" className="font-medium">
                  {m.qty > 0 ? "+" : ""}
                  {formatQty(m.qty)}
                </Td>
                <Td>{m.reason ?? (m.refType ? humanize(m.refType) : "")}</Td>
                <Td>{m.actor ?? "The system"}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          basePath="/inventory/movements"
          page={page}
          pageSize={pageSize}
          total={total}
          params={{ q, warehouse: warehouseId, type }}
        />
      </Card>
    </>
  );
}
