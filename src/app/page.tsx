import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { IndustryArt } from "@/components/art/industry-art";
import { RoleArt } from "@/components/art/role-art";
import { JourneyArt } from "@/components/art/spot-art";
import { WarehouseScene } from "@/components/marketing/warehouse-scene";
import { Notebooks } from "@/components/marketing/notebooks";
import { RoleExplorer } from "@/components/marketing/role-explorer";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { ButtonLink } from "@/components/ui/button";
import { PRODUCT } from "@/lib/brand";
import { INDUSTRIES, INDUSTRY_IDS } from "@/lib/industries";

export const metadata: Metadata = {
  title: { absolute: `${PRODUCT}: see how an ERP runs a company` },
};

const QUESTIONS = [
  {
    question: "Can we promise 96 bottles for Friday?",
    apart: "Sales checks this morning's sheet. The website has sold 40 since.",
    together: "Every channel reserves from the same stock, so the figure is right when you look.",
  },
  {
    question: "What should we buy this week?",
    apart: "Someone walks the aisles and writes a list.",
    together: "Items running low are listed, with a quantity in whole cases.",
  },
  {
    question: "Who agreed to this purchase?",
    apart: "A message thread, if anyone can find it.",
    together: "Large orders wait for a second person, and the record keeps the name and time.",
  },
  {
    question: "Why are we 12 units short?",
    apart: "Two spreadsheets disagree and nobody knows which is right.",
    together: "Every unit in or out is one line in a ledger that nobody can edit.",
  },
];

const PLACES = [
  {
    title: "Sell",
    text: "Orders from distributors, shops, your website and marketplaces arrive in one list. Confirm one and its stock is reserved.",
    screens: "Sales orders",
    art: <JourneyArt kind="sell" className="w-full max-w-72" />,
  },
  {
    title: "Buy",
    text: "See what is running low, order it in whole cases, get large orders approved, then count what the lorry brings.",
    screens: "Purchase orders",
    art: <JourneyArt kind="buy" className="w-full max-w-72" />,
  },
  {
    title: "Store",
    text: "Know what you have, where it is and when it expires. Move it between warehouses, and correct it when a count is off.",
    screens: "Stock on hand, transfers, stock ledger",
    art: <JourneyArt kind="move" className="w-full max-w-72" />,
  },
  {
    title: "Control",
    text: "Decide who may do what, set the limit for approvals, and look up who changed anything and when.",
    screens: "Company settings, audit log",
    art: <RoleArt role="admin" className="w-full max-w-56" />,
  },
];

const ENGINEERING = [
  {
    promise: "Two people cannot sell the last carton",
    how: "Confirming an order locks its stock rows in PostgreSQL until the reservation is saved. The second person is told there is not enough.",
  },
  {
    promise: "A marketplace order is never imported twice",
    how: "The channel and its reference are unique together. If Amazon sends the same order again, it gets the first one back.",
  },
  {
    promise: "Nobody can rewrite history",
    how: "The stock ledger and the audit log only accept new lines. The database itself rejects edits and deletions.",
  },
  {
    promise: "Hiding a button is not the lock",
    how: "The server checks the role and the company on every page and every action, whatever the browser shows.",
  },
];

const FAQ = [
  {
    q: "What does ERP stand for?",
    a: "Enterprise resource planning. In plain words: one place that knows what a company owns, owes and has promised, and that decides who may change it.",
  },
  {
    q: "Is it just a dashboard?",
    a: "No. A dashboard shows numbers. An ERP also holds the rules behind them: you cannot promise stock you do not have, and you cannot approve your own purchase. The dashboard is the window, not the building.",
  },
  {
    q: "Why not keep using spreadsheets?",
    a: "For one team, a spreadsheet is fine. With four teams, each has its own copy, every copy is a little out of date, and nothing stops a wrong entry. That is usually when a company moves to an ERP.",
  },
  {
    q: `What is missing from ${PRODUCT}?`,
    a: "Accounting, payroll and manufacturing. It covers the part of an ERP that moves goods: sales, stock, purchasing, approvals and the audit trail.",
  },
  {
    q: "Is my demo company private?",
    a: "Other demo companies cannot see it. It is still a demo, so use made-up names and figures.",
  },
];

const heading = "text-3xl leading-10 font-semibold font-stretch-semi-expanded text-balance";
const lead = "text-muted mt-4 max-w-[60ch] text-base leading-7";
const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";
const section = `${container} scroll-mt-8 py-16 sm:py-24`;

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="bg-surface border-line border-b">
          <div className={`${container} pt-8 pb-12 sm:pt-10`}>
            <div className="mb-8 grid items-end gap-x-12 gap-y-5 lg:grid-cols-[6fr_5fr]">
              <h1 className="text-4xl leading-11 font-semibold text-balance font-stretch-semi-expanded sm:text-5xl sm:leading-14">
                Open up a company and see how an ERP runs it
              </h1>
              <div>
                <p className="text-muted max-w-[54ch] text-base leading-6">
                  An ERP is the one system that every department works from. Press the button in the building
                  to follow a single order, then put your own name on the door.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ButtonLink href="/setup">Set up your company</ButtonLink>
                  <ButtonLink href="/login" variant="secondary">
                    Open the sample company
                  </ButtonLink>
                </div>
              </div>
            </div>
            <WarehouseScene />
          </div>
        </div>

        <section id="why" className={section}>
          <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[5fr_6fr]">
            <div>
              <h2 className={heading}>Four notebooks, four answers</h2>
              <p className={lead}>
                Most companies start with one spreadsheet per team. It works until two teams need the same
                number. Sales says 864, the warehouse counts 859, and somebody has already promised the
                difference. An ERP replaces the copies with one record that all of them read and write.
              </p>
            </div>
            <Notebooks />
          </div>
          <div className="border-ink mt-14 border-t-[3px]">
            <div className="text-muted hidden grid-cols-[4fr_5fr_5fr] gap-10 py-3 md:grid">
              <span>The question</span>
              <span>With separate files</span>
              <span>With one system</span>
            </div>
            {QUESTIONS.map((q) => (
              <div
                key={q.question}
                className="border-line-strong grid gap-x-10 gap-y-3 border-t py-5 leading-6 md:grid-cols-[4fr_5fr_5fr]"
              >
                <h3 className="text-base font-semibold">{q.question}</h3>
                <p className="text-muted">
                  <span className="text-ink font-medium md:hidden">Separate files: </span>
                  {q.apart}
                </p>
                <p>
                  <span className="font-medium md:hidden">One system: </span>
                  {q.together}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="tour" className="bg-surface border-line scroll-mt-0 border-y">
          <div className={section}>
            <h2 className={heading}>Inside the app there are four places to be</h2>
            <p className={lead}>
              The menu follows the goods. Every screen has a short “How this works”, and any dotted word
              explains itself when you point at it.
            </p>
            <div className="border-ink bg-ink mt-10 grid gap-[3px] border-[3px] md:grid-cols-2">
              {PLACES.map((p) => (
                <div
                  key={p.title}
                  className="bg-surface grid items-end gap-6 p-5 sm:grid-cols-[1fr_minmax(0,13rem)] sm:p-7"
                >
                  <div className="self-start">
                    <h3 className="text-xl font-semibold">{p.title}</h3>
                    <p className="mt-2 leading-6">{p.text}</p>
                    <p className="text-muted mt-3 text-[13px] leading-5">{p.screens}</p>
                  </div>
                  {p.art}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="roles" className={section}>
          <h2 className={heading}>Seven roles, each with its own tool</h2>
          <p className={`${lead} mb-10`}>
            Work passes from one role to the next, and nobody can approve a purchase they raised. Pick a role
            to see its day.
          </p>
          <RoleExplorer />
        </section>

        <section id="industries" className="bg-surface border-line scroll-mt-0 border-y">
          <div className={section}>
            <h2 className={heading}>Take your industry off the shelf</h2>
            <p className={lead}>
              The workflow stays the same. The products, suppliers, customers, wording and limits change with
              the trade.
            </p>
            <ul className="mt-10 grid gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
              {INDUSTRY_IDS.map((id) => (
                <li key={id}>
                  <Link href={`/setup?industry=${id}`} className="group block h-full">
                    <span className="border-ink group-hover:bg-sunken block border-b-[6px] px-4 pt-4 transition-colors duration-150">
                      <IndustryArt industry={id} className="mx-auto h-32" />
                    </span>
                    <span className="block px-3 pt-4">
                      <span className="block text-base font-semibold group-hover:underline">
                        {INDUSTRIES[id].label}
                      </span>
                      <span className="text-muted mt-1 block leading-5">{INDUSTRIES[id].difference}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="built" className={section}>
          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[4fr_7fr]">
            <div>
              <h2 className={heading}>What keeps the numbers right</h2>
              <p className={lead}>
                Screens are the easy part of an ERP. The hard part is staying correct when many people work at
                once. {PRODUCT} is built with Next.js, PostgreSQL and Drizzle, and unit, integration and
                browser tests run on every change.
              </p>
            </div>
            <dl className="border-ink border-t-[3px]">
              {ENGINEERING.map((e) => (
                <div
                  key={e.promise}
                  className="border-line-strong grid gap-x-10 gap-y-1 border-b py-5 sm:grid-cols-2"
                >
                  <dt className="text-base leading-6 font-semibold">{e.promise}</dt>
                  <dd className="text-muted leading-6">{e.how}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="questions" className="bg-surface border-line scroll-mt-0 border-t">
          <div className={`${section} grid gap-x-16 gap-y-8 lg:grid-cols-[4fr_7fr]`}>
            <h2 className={heading}>Questions people ask first</h2>
            <div className="border-ink border-t-[3px]">
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0} className="border-line-strong group border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown
                      size={18}
                      strokeWidth={1.75}
                      className="shrink-0 transition-transform duration-150 group-open:rotate-180"
                    />
                  </summary>
                  <p className="text-muted max-w-[64ch] pb-5 text-base leading-7">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
