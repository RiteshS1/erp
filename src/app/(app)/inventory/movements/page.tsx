import type { Metadata } from "next";
import { Badge, type Tone } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Pagination } from "@/components/ui/filter-tabs";
import { FilterBar } from "@/components/ui/search-form";
import { EmptyRow, Table, Td, Th } from "@/components/ui/table";
import { listMovements, listWarehouses } from "@/modules/inventory/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Movement ledger" };

const TYPES = ["receipt", "issue", "transfer_out", "transfer_in", "adjustment", "return"];
const TONE: Record<string, Tone> = {
  receipt: "ok",
  issue: "brand",
  transfer_out: "warn",
  transfer_in: "info",
  adjustment: "bad",
  return: "neutral",
};

export default async function MovementsPage({ searchParams }: PageProps<"/inventory/movements">) {
  await requirePagePermission("inventory:view");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 50) : undefined;
  const warehouseId = typeof sp.warehouse === "string" && sp.warehouse ? sp.warehouse : undefined;
  const type = TYPES.find((t) => t === sp.type);
  const page = Number(sp.page) || 1;
  const [warehouses, { rows, total, pageSize }] = await Promise.all([
    listWarehouses(),
    listMovements({ q, warehouseId, type, page }),
  ]);

  return (
    <>
      <PageHeader
        title="Movement ledger"
        description="Append-only history of every unit that moved, and why."
      />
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
              options: TYPES.map((t) => ({ value: t, label: t.replace("_", " ") })),
            },
          ]}
        />
        <Table>
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Type</Th>
              <Th>SKU</Th>
              <Th>Warehouse</Th>
              <Th>Batch</Th>
              <Th align="right">Qty</Th>
              <Th>Reference / reason</Th>
              <Th>By</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow colSpan={8}>No movements match these filters.</EmptyRow>}
            {rows.map((m) => (
              <tr key={m.id}>
                <Td className="text-muted text-xs whitespace-nowrap">
                  {m.at.toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                </Td>
                <Td>
                  <Badge tone={TONE[m.type]}>{m.type.replace("_", " ")}</Badge>
                </Td>
                <Td>
                  <span className="font-mono text-xs">{m.sku}</span>
                  <div className="text-faint text-[11px]">{m.product}</div>
                </Td>
                <Td className="text-muted">{m.warehouse}</Td>
                <Td className="text-muted font-mono text-xs">{m.batchNo ?? "—"}</Td>
                <Td align="right" className={m.qty < 0 ? "text-bad" : "text-ok"}>
                  {m.qty > 0 ? "+" : ""}
                  {m.qty.toLocaleString("en-IN")}
                </Td>
                <Td className="text-muted text-xs">{m.reason ?? m.refType?.replace("_", " ") ?? "—"}</Td>
                <Td className="text-muted text-xs">{m.actor ?? "system"}</Td>
              </tr>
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
