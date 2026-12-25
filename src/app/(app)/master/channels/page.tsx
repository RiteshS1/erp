import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { listChannels } from "@/modules/master/queries";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "Sales channels" };

export default async function ChannelsPage() {
  await requirePagePermission("master:view");
  const rows = await listChannels();
  return (
    <>
      <PageHeader
        title="Sales channels"
        description="Where orders come from. All channels sell from the same stock pool."
      />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>Default warehouse</Th>
              <Th>Order API</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <Td className="font-mono text-xs">{c.code}</Td>
                <Td>{c.name}</Td>
                <Td>
                  <Badge tone="info">{c.type}</Badge>
                </Td>
                <Td>{c.warehouse ?? "—"}</Td>
                <Td>
                  {c.hasApi ? (
                    <code className="text-xs">POST /api/channels/{c.code}/orders</code>
                  ) : (
                    <span className="text-faint">entered in ERP</span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
