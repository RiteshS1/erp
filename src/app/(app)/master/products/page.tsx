import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { listProducts } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requirePagePermission("master:view");
  const rows = await listProducts();
  return (
    <>
      <PageHeader
        title="Products"
        description={`${rows.length} SKUs · prices exclude GST · MRP is the legal maximum retail price`}
      />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>SKU</Th>
              <Th>Product</Th>
              <Th>Barcode</Th>
              <Th>HSN</Th>
              <Th align="right">GST</Th>
              <Th align="right">Case</Th>
              <Th align="right">Cost</Th>
              <Th align="right">Selling</Th>
              <Th align="right">MRP</Th>
              <Th align="right">Margin</Th>
              <Th>Shelf life</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <Td className="font-mono text-xs">{p.sku}</Td>
                <Td>
                  {p.name}
                  <div className="text-faint text-[11px]">
                    {p.brand} · {p.category}
                  </div>
                </Td>
                <Td className="text-muted font-mono text-xs">{p.barcode}</Td>
                <Td className="text-muted">{p.hsnCode}</Td>
                <Td align="right">{p.gstRateBps / 100}%</Td>
                <Td align="right">{p.unitsPerCase}</Td>
                <Td align="right">{formatINR(p.costPrice)}</Td>
                <Td align="right">{formatINR(p.sellingPrice)}</Td>
                <Td align="right">{formatINR(p.mrp)}</Td>
                <Td align="right">{(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100).toFixed(1)}%</Td>
                <Td>{p.shelfLifeDays ? `${p.shelfLifeDays} days` : <Badge>non-perishable</Badge>}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
