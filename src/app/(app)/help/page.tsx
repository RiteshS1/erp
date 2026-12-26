import type { Metadata } from "next";
import Link from "next/link";
import { linkClass } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { PRODUCT } from "@/lib/brand";
import { PURCHASE_FLOW, SALES_FLOW, TRANSFER_FLOW, type Flow } from "@/lib/flows";
import { GLOSSARY } from "@/lib/glossary";
import { requirePagePermission } from "@/server/session";

export const metadata: Metadata = { title: "How it works" };

const FLOWS: { title: string; intro: string; href: string; link: string; flow: Flow }[] = [
  {
    title: "Buying from a supplier",
    intro: "Goods come in. Stock rises only when the warehouse has counted them.",
    href: "/purchasing/orders",
    link: "Purchase orders",
    flow: PURCHASE_FLOW,
  },
  {
    title: "Moving between warehouses",
    intro: "Goods change place. The company owns the same amount before and after.",
    href: "/inventory/transfers",
    link: "Transfers",
    flow: TRANSFER_FLOW,
  },
  {
    title: "Selling to a customer",
    intro: "Goods go out. Confirming promises the stock; shipping removes it.",
    href: "/sales/orders",
    link: "Sales orders",
    flow: SALES_FLOW,
  },
];

export default async function HelpPage() {
  await requirePagePermission("dashboard:view");
  const terms = Object.entries(GLOSSARY).sort(([, a], [, b]) => a.term.localeCompare(b.term));
  return (
    <>
      <PageHeader title={`How ${PRODUCT} works`} />
      <p className="mb-8 max-w-[72ch] text-base leading-7">
        An ERP is one shared record of what a company owns, owes and has promised. When the warehouse receives
        a carton, sales can sell it and finance can value it straight away, because all three read the same
        figures. Everything here is one of three journeys that goods take.
      </p>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        {FLOWS.map((f) => (
          <Card key={f.title}>
            <CardHeader title={f.title} />
            <div className="p-4">
              <p className="leading-5">{f.intro}</p>
              <ol className="mt-5 flex flex-col">
                {f.flow.stages.map((s, i) => (
                  <li key={s.status} className="relative grid grid-cols-[1.5rem_1fr] gap-3 pb-5 last:pb-0">
                    {i < f.flow.stages.length - 1 && (
                      <span
                        className="bg-line-strong absolute top-6 bottom-0 left-3 w-px"
                        aria-hidden="true"
                      />
                    )}
                    <span className="bg-sunken grid size-6 place-items-center rounded-full text-xs font-semibold">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold">{s.label}</h3>
                      <p className="text-muted leading-5">
                        {s.now} {s.next}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link href={f.href} className={`${linkClass} mt-5 inline-block`}>
                {f.link}
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-semibold font-stretch-semi-expanded">Terms</h2>
      <p className="text-muted mt-1">
        Dotted words anywhere in the app show the same explanation when you point at them.
      </p>
      <dl className="mt-5 columns-1 gap-10 md:columns-2 xl:columns-3">
        {terms.map(([id, t]) => (
          <div key={id} className="mb-5 break-inside-avoid">
            <dt className="font-semibold">{t.term}</dt>
            <dd className="text-muted mt-0.5 leading-5">{t.text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
