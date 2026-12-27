import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { INDUSTRY_IDS, type Industry } from "@/lib/industries";
import { ROLES, type Role } from "@/lib/rbac";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up your company" };

export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <>
      <SiteHeader setup={false} />
      <main className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
        <h1 className="text-3xl leading-10 font-semibold font-stretch-semi-expanded">Set up your company</h1>
        <p className="text-muted mt-2 max-w-[64ch] text-base leading-7">
          Four choices. You get a working company with products, stock, customers and three weeks of orders.
          It is separate from everyone else&apos;s.
        </p>
        <Suspense>
          <Form searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

/** Links can preselect an industry or a role. The key applies them when the form is already open. */
async function Form({ searchParams }: Pick<PageProps<"/setup">, "searchParams">) {
  const { industry, role } = await searchParams;
  return (
    <SetupForm
      key={`${industry}-${role}`}
      initialIndustry={INDUSTRY_IDS.find((i) => i === industry) ?? ("consumer_goods" satisfies Industry)}
      initialRole={ROLES.find((r) => r === role) ?? ("admin" satisfies Role)}
    />
  );
}
