import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { listWarehousesWithStock } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Warehouses" };

export default async function WarehousesPage() {
  await requirePagePermission("master:view");
  const rows = await listWarehousesWithStock();
  return (
    <>
      <PageHeader
        title="Warehouses"
        description="State code drives GST: same state as the customer → CGST+SGST, else IGST."
      />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>City</Th>
              <Th>GST state</Th>
              <Th align="right">SKUs in stock</Th>
              <Th align="right">Units</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.id}>
                <Td className="font-mono text-xs">{w.code}</Td>
                <Td>{w.name}</Td>
                <Td>
                  <Badge tone="info">{w.type.replace("_", " ")}</Badge>
                </Td>
                <Td>{w.city}</Td>
                <Td>{w.state_code}</Td>
                <Td align="right">{w.skus}</Td>
                <Td align="right">{w.units.toLocaleString("en-IN")}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
