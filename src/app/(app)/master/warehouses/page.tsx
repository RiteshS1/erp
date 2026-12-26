import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui/card";
import { Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatQty } from "@/lib/format";
import { listWarehousesWithStock } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Warehouses" };

const KIND: Record<string, string> = {
  central_dc: "Central warehouse",
  regional_dc: "Regional warehouse",
  dark_store: "Dark store (online orders only)",
  retail_store: "Shop",
};

export default async function WarehousesPage() {
  const user = await requirePagePermission("master:view");
  const rows = await listWarehousesWithStock(user.companyId);
  return (
    <>
      <PageHeader title="Warehouses" guide="warehouses" />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>City</Th>
              <Th>State code</Th>
              <Th align="right">Products held</Th>
              <Th align="right">Units</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <Tr key={w.id}>
                <Td>
                  <span className="font-medium">{w.name}</span>
                  <Sub>
                    <span className="code">{w.code}</span>
                  </Sub>
                </Td>
                <Td>{KIND[w.type] ?? w.type}</Td>
                <Td>{w.city}</Td>
                <Td>{w.state_code}</Td>
                <Td align="right">{w.skus}</Td>
                <Td align="right">{formatQty(w.units)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
