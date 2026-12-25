import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { listCustomers, listSuppliers } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Customers & suppliers" };

export default async function PartnersPage() {
  await requirePagePermission("master:view");
  const [customers, suppliers] = await Promise.all([listCustomers(), listSuppliers()]);
  return (
    <>
      <PageHeader
        title="Customers & suppliers"
        description="Business partners with GSTIN, state and payment terms."
      />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader title={`Customers (${customers.length})`} />
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>Type</Th>
                <Th>GSTIN</Th>
                <Th>State</Th>
                <Th align="right">Credit limit</Th>
                <Th align="right">Terms</Th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <Td className="font-mono text-xs">{c.code}</Td>
                  <Td>{c.name}</Td>
                  <Td>
                    <Badge tone="brand">{c.type.replace("_", " ")}</Badge>
                  </Td>
                  <Td className="text-muted font-mono text-xs">{c.gstin ?? "—"}</Td>
                  <Td>{c.stateCode}</Td>
                  <Td align="right">{formatINR(c.creditLimit)}</Td>
                  <Td align="right">{c.paymentTermsDays} days</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title={`Suppliers (${suppliers.length})`} />
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>GSTIN</Th>
                <Th>State</Th>
                <Th>Email</Th>
                <Th align="right">Terms</Th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <Td className="font-mono text-xs">{s.code}</Td>
                  <Td>{s.name}</Td>
                  <Td className="text-muted font-mono text-xs">{s.gstin ?? "—"}</Td>
                  <Td>{s.stateCode}</Td>
                  <Td className="text-muted">{s.email}</Td>
                  <Td align="right">{s.paymentTermsDays} days</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
