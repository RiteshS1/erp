import type { Metadata } from "next";
import Link from "next/link";
import { linkClass } from "@/components/ui/button";
import { Card, CardHeader, Fact, Facts, PageHeader } from "@/components/ui/card";
import { Sub, Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { INDUSTRIES } from "@/lib/industries";
import { ROLE_LABEL } from "@/lib/rbac";
import { demoApiKey, demoPassword } from "@/modules/company/credentials";
import { listMembers } from "@/modules/company/queries";
import { getCurrentCompany, requirePagePermission } from "@/server/session";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Company settings" };

export default async function SettingsPage() {
  const user = await requirePagePermission("company:manage");
  const [company, members] = await Promise.all([getCurrentCompany(), listMembers(user.companyId)]);
  return (
    <>
      <PageHeader title="Company settings" guide="settings" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <SettingsForm
            name={company.name}
            brandColor={company.brandColor}
            approvalLimit={company.approvalLimit / 100}
          />
          <Card>
            <CardHeader
              title="People"
              action={
                <Link href="/help#access" className={linkClass}>
                  What each role can do
                </Link>
              }
            />
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Role</Th>
                  <Th>Access</Th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <Tr key={m.id}>
                    <Td>
                      <span className="font-medium">{m.name}</span>
                      <Sub>{m.email}</Sub>
                    </Td>
                    <Td>{ROLE_LABEL[m.role]}</Td>
                    <Td>{m.isActive ? "Active" : "Blocked"}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
        <Card>
          <CardHeader title="About this company" />
          <Facts>
            <Fact label="Industry">{INDUSTRIES[company.industry].label}</Fact>
            <Fact label="Created">{formatDate(company.createdAt)}</Fact>
            <Fact label="Tax">Indian GST, in rupees</Fact>
            {company.isDemo && (
              <>
                <Fact label="Password">
                  <span className="code break-all">{demoPassword(company.slug)}</span>
                  <p className="text-muted text-[13px]">For every person listed here</p>
                </Fact>
                <Fact label="Amazon API key">
                  <span className="code break-all">{demoApiKey(company.slug)}</span>
                  <p className="text-muted text-[13px]">Sent as x-api-key with each order</p>
                </Fact>
              </>
            )}
          </Facts>
        </Card>
      </div>
    </>
  );
}
