import type { Metadata } from "next";
import { Logo } from "@/components/shell/logo";
import { DEMO_PASSWORD, PRODUCTS, USERS } from "@/db/seed-data";
import { COMPANY } from "@/lib/brand";
import { formatINR } from "@/lib/money";
import { ROLE_LABEL } from "@/lib/rbac";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="bg-surface flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="text-3xl leading-10 font-semibold font-stretch-semi-expanded">
            Buying, stock and sales for {COMPANY}
          </h1>
          <p className="text-muted mt-3 mb-8 leading-6">
            A demo ERP for a consumer goods company with five warehouses and six sales channels. All data is
            made up.
          </p>
          <LoginForm
            password={DEMO_PASSWORD}
            demoUsers={USERS.map((u) => ({ email: u.email, role: ROLE_LABEL[u.role] }))}
          />
        </div>
      </div>
      <div className="bg-mark hidden items-center justify-center p-12 lg:flex" aria-hidden="true">
        <CartonLabel />
      </div>
    </main>
  );
}

/** A real carton label for a real product in the demo data: everything on it is a field in the system. */
function CartonLabel() {
  const p = PRODUCTS[0];
  const rows = [
    ["SKU", p.sku],
    ["HSN", p.hsnCode],
    ["GST", `${p.gstRateBps / 100}%`],
    ["MRP", formatINR(p.mrp)],
    ["Shelf life", `${p.shelfLifeDays} days`],
    ["Case", `${p.unitsPerCase} units`],
  ];
  // Bar widths come from the SKU's characters, so each product would get its own pattern.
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
