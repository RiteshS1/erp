import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/shell/logo";
import { linkClass } from "@/components/ui/button";
import { consumerGoods } from "@/db/packs/consumer-goods";
import { SAMPLE_COMPANY } from "@/db/seed-data";
import { formatINR } from "@/lib/money";
import { ROLE_LABEL, ROLES } from "@/lib/rbac";
import { enterSampleCompanyAction, switchRoleAction } from "@/modules/company/actions";
import { getRememberedCompany } from "@/modules/company/queries";
import { LoginForm } from "./login-form";
import { RoleButtons } from "./role-buttons";

export const metadata: Metadata = { title: "Sign in" };

const roles = ROLES.map((id) => ({ id, label: ROLE_LABEL[id] }));

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="bg-surface flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Home" className="self-start">
          <Logo />
        </Link>
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="mb-6 text-3xl leading-10 font-semibold font-stretch-semi-expanded">Sign in</h1>
          <LoginForm />
          <Suspense>
            <RememberedCompany />
          </Suspense>
          <section className="border-line mt-8 border-t pt-6">
            <h2 className="font-semibold">Look around {SAMPLE_COMPANY.name}</h2>
            <p className="text-muted mt-1 leading-5">
              The sample company sells snacks, drinks and home care. Each role sees different screens and
              buttons.
            </p>
            <RoleButtons roles={roles} enter={enterSampleCompanyAction} />
          </section>
          <p className="text-muted mt-8">
            Prefer your own name on it?{" "}
            <Link href="/setup" className={`${linkClass} text-ink`}>
              Set up a company
            </Link>
          </p>
        </div>
      </div>
      <div className="bg-mark hidden items-center justify-center p-12 lg:flex" aria-hidden="true">
        <CartonLabel />
      </div>
    </main>
  );
}

/** The company this browser created earlier, if any. */
async function RememberedCompany() {
  const company = await getRememberedCompany();
  if (!company) return null;
  return (
    <section className="border-line mt-8 border-t pt-6">
      <h2 className="font-semibold">Return to {company.name}</h2>
      <p className="text-muted mt-1 leading-5">The company you set up in this browser.</p>
      <RoleButtons roles={roles} enter={switchRoleAction} />
    </section>
  );
}

/** Carton label illustration built from a product in the demo data. */
function CartonLabel() {
  const p = consumerGoods.products[0];
  const rows = [
    ["SKU", p.sku],
    ["HSN", p.hsnCode],
    ["GST", `${p.gstRateBps / 100}%`],
    ["MRP", formatINR(p.mrp)],
    ["Shelf life", `${p.shelfLifeDays} days`],
    ["Case", `${p.unitsPerCase} units`],
  ];
  /* Bar widths are derived from the SKU. */
  const bars = [...p.sku.repeat(9)].map((c) => (c.charCodeAt(0) % 4) + 1);
  return (
    <div className="bg-surface text-ink w-full max-w-md -rotate-2 rounded-sm p-8 shadow-[0_12px_32px_rgb(24_25_27/0.18)]">
      <p className="text-4xl leading-11 font-semibold font-stretch-semi-condensed">{p.name}</p>
      <p className="mt-2 text-lg">Bhiwandi Central DC</p>
      <dl className="border-ink mt-6 grid grid-cols-3 border-t-2">
        {rows.map(([k, v]) => (
          <div key={k} className="border-line-strong border-b py-3">
            <dt className="text-muted text-[13px]">{k}</dt>
            <dd className="code text-lg font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex h-20 gap-[2px] overflow-hidden">
        {bars.map((w, i) => (
          <span key={i} className="bg-ink h-full shrink-0" style={{ width: w * 1.5 }} />
        ))}
      </div>
    </div>
  );
}
