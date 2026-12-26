import type { Metadata } from "next";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { Term } from "@/components/ui/term";
import { formatRupees, humanize } from "@/lib/format";
import { listCustomers, listSuppliers } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Customers & suppliers" };

export default async function PartnersPage() {
  const user = await requirePagePermission("master:view");
  const [customers, suppliers] = await Promise.all([
    listCustomers(user.companyId),
    listSuppliers(user.companyId),
  ]);
  return (
    <>
      <PageHeader title="Customers & suppliers" guide="partners" />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Customers" />
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Type</Th>
                <Th>
                  <Term id="gstin" />
                </Th>
                <Th>State code</Th>
                <Th align="right">
                  <Term id="creditLimit" />
                </Th>
                <Th align="right">
                  <Term id="terms" />
                </Th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <span className="font-medium">{c.name}</span>
                    <Sub>
                      <span className="code">{c.code}</span>
                    </Sub>
                  </Td>
                  <Td>{humanize(c.type)}</Td>
                  <Td className="code">{c.gstin ?? "Not registered"}</Td>
                  <Td>{c.stateCode}</Td>
                  <Td align="right">{c.creditLimit ? formatRupees(c.creditLimit) : "No credit"}</Td>
                  <Td align="right">{c.paymentTermsDays ? `${c.paymentTermsDays} days` : "Pays now"}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Suppliers" />
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>
                  <Term id="gstin" />
                </Th>
                <Th>State code</Th>
                <Th>Email</Th>
                <Th align="right">
                  <Term id="terms" />
                </Th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <Tr key={s.id}>
                  <Td>
                    <span className="font-medium">{s.name}</span>
                    <Sub>
                      <span className="code">{s.code}</span>
                    </Sub>
                  </Td>
                  <Td className="code">{s.gstin ?? "Not registered"}</Td>
                  <Td>{s.stateCode}</Td>
                  <Td>{s.email}</Td>
                  <Td align="right">{s.paymentTermsDays} days</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
