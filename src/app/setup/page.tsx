import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/shell/logo";
import { INDUSTRY_IDS, type Industry } from "@/lib/industries";
import { ROLES, type Role } from "@/lib/rbac";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up your company" };

export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <>
      <header className="bg-surface border-line border-b">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="Home">
            <Logo />
          </Link>
          <Link href="/login" className="hover:bg-sunken rounded-md px-3 py-2 font-medium">
            Sign in
          </Link>
        </div>
      </header>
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
    </>
  );
}

/** Links from the landing page can preselect an industry or a role. */
async function Form({ searchParams }: Pick<PageProps<"/setup">, "searchParams">) {
  const { industry, role } = await searchParams;
  return (
    <SetupForm
      initialIndustry={INDUSTRY_IDS.find((i) => i === industry) ?? ("consumer_goods" satisfies Industry)}
      initialRole={ROLES.find((r) => r === role) ?? ("admin" satisfies Role)}
    />
  );
}
