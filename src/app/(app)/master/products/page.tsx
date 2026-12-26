import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui/card";
import { Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatINR } from "@/lib/money";
import { listProducts } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requirePagePermission("master:view");
  const rows = await listProducts();
  return (
    <>
      <PageHeader title="Products" description="Cost and selling prices are before GST" guide="products" />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Barcode</Th>
              <Th>
                <Term id="hsn" />
              </Th>
              <Th align="right">
                <Term id="gst" />
              </Th>
              <Th align="right">
                <Term id="case" />
              </Th>
              <Th align="right">Cost</Th>
              <Th align="right">Selling</Th>
              <Th align="right">
                <Term id="mrp" />
              </Th>
              <Th align="right">Margin</Th>
              <Th>Shelf life</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <Tr key={p.id}>
                <Td>
                  <span className="font-medium">{p.name}</span>
                  <Sub>
                    <span className="code">{p.sku}</span>, {p.category}
                  </Sub>
                </Td>
                <Td className="code">{p.barcode}</Td>
                <Td className="code">{p.hsnCode}</Td>
                <Td align="right">{p.gstRateBps / 100}%</Td>
                <Td align="right">{p.unitsPerCase}</Td>
                <Td align="right">{formatINR(p.costPrice)}</Td>
                <Td align="right">{formatINR(p.sellingPrice)}</Td>
                <Td align="right">{formatINR(p.mrp)}</Td>
                <Td align="right">{(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100).toFixed(1)}%</Td>
                <Td>{p.shelfLifeDays ? `${p.shelfLifeDays} days` : "Does not expire"}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
