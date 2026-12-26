import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { listChannels } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Sales channels" };

const BUYER: Record<string, string> = {
  b2b: "Businesses, on credit",
  d2c: "Consumers, directly",
  marketplace: "Consumers, through a marketplace",
  pos: "Walk-in customers",
};

export default async function ChannelsPage() {
  const user = await requirePagePermission("master:view");
  const rows = await listChannels(user.companyId);
  return (
    <>
      <PageHeader title="Sales channels" guide="channels" />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Name</Th>
              <Th>Sells to</Th>
              <Th>Ships from</Th>
              <Th>Orders arrive by</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <Tr key={c.id}>
                <Td className="code">{c.code}</Td>
                <Td>{c.name}</Td>
                <Td>{BUYER[c.type] ?? c.type}</Td>
                <Td>{c.warehouse ?? "Chosen per order"}</Td>
                <Td>
                  {c.hasApi ? (
                    <code className="bg-canvas rounded px-1.5 py-0.5 text-xs">
                      POST /api/channels/{c.code}/orders
                    </code>
                  ) : (
                    "Typed in here"
                  )}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
