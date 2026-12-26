import type { Metadata } from "next";
import Link from "next/link";
import { OrderDemo } from "@/components/marketing/order-demo";
import { RoleExplorer } from "@/components/marketing/role-explorer";
import { Logo } from "@/components/shell/logo";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { PRODUCT } from "@/lib/brand";
import { INDUSTRIES, INDUSTRY_IDS } from "@/lib/industries";

export const metadata: Metadata = {
  title: { absolute: `${PRODUCT}: an ERP you can shape to your company` },
};

const QUESTIONS = [
  {
    question: "Can we promise 96 cartons for Friday?",
    apart: "Sales checks this morning's sheet. The website has sold 40 of them since.",
    together: "Every channel reserves from the same stock, so the figure is right when you look.",
  },
  {
    question: "What should we buy this week?",
    apart: "Someone walks the aisles and writes a list.",
    together: "Items below their reorder point are listed, with a quantity in whole cases.",
  },
  {
    question: "Who agreed to this purchase?",
    apart: "A message thread, if anyone can find it.",
    together: "Large orders wait for a second person, and the record keeps the name and time.",
  },
  {
    question: "Why are we 12 units short?",
    apart: "Two spreadsheets disagree and nobody knows which one is right.",
    together: "Every unit in or out is one line in a ledger that cannot be edited.",
  },
];

const heading = "text-3xl leading-10 font-semibold font-stretch-semi-expanded text-balance";
const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

export default function LandingPage() {
  return (
    <>
      <header className="bg-surface border-line border-b">
        <div className={`${container} flex h-16 items-center justify-between gap-4`}>
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Site">
            <Link href="#why" className="text-muted hover:text-ink hidden sm:block">
              Why an ERP
            </Link>
            <Link href="#roles" className="text-muted hover:text-ink hidden sm:block">
              Roles
            </Link>
            <Link href="#industries" className="text-muted hover:text-ink hidden sm:block">
              Industries
            </Link>
            <Link href="/login" className="hover:bg-sunken rounded-md px-3 py-2 font-medium">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <div className="bg-surface border-line border-b">
          <div
            className={`${container} grid items-center gap-10 py-12 lg:max-h-[860px] lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-10`}
          >
            <div>
              <h1 className="text-4xl leading-11 font-semibold text-balance font-stretch-semi-expanded sm:text-5xl sm:leading-14">
                Buying, stock and sales in one system the whole company shares
              </h1>
              <p className="text-muted mt-5 max-w-[48ch] text-lg leading-7">
                That is what an ERP is. {PRODUCT} is one you can try as your own: choose an industry, add your
                name and colour, and walk in as any role.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/setup" className="h-11 px-5 text-base">
                  Set up your company
                </ButtonLink>
                <ButtonLink href="/login" variant="secondary" className="h-11 px-5 text-base">
                  Open the sample company
                </ButtonLink>
              </div>
            </div>
            <OrderDemo />
          </div>
        </div>

        <section id="why" className={`${container} scroll-mt-8 py-16 sm:py-24`}>
          <h2 className={`${heading} max-w-[24ch]`}>Most companies start with one spreadsheet per team</h2>
          <p className="text-muted mt-4 max-w-[64ch] text-base leading-7">
            It works until two teams need the same number. An ERP, short for enterprise resource planning,
            keeps one record of what the company owns, owes and has promised, and controls who may change it.
            The screens are only the view. The shared record and its rules are the point.
          </p>
          <div className="border-line-strong mt-10 border-t">
            <div className="text-muted hidden grid-cols-[4fr_5fr_5fr] gap-10 py-3 md:grid">
              <span>The question</span>
              <span>With separate files</span>
              <span>With one system</span>
            </div>
            {QUESTIONS.map((q) => (
              <div
                key={q.question}
                className="border-line grid gap-x-10 gap-y-3 border-t py-5 leading-6 md:grid-cols-[4fr_5fr_5fr]"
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

        <section id="roles" className="bg-surface border-line scroll-mt-8 border-y">
          <div className={`${container} py-16 sm:py-24`}>
            <h2 className={`${heading} max-w-[26ch]`}>
              Seven roles, each with its own job and its own limits
            </h2>
            <p className="text-muted mt-4 mb-10 max-w-[64ch] text-base leading-7">
              Work passes from one role to the next, and no one person can order goods, approve the spending
              and confirm the delivery. Choose a role to see its day.
            </p>
            <RoleExplorer />
          </div>
        </section>

        <section id="industries" className={`${container} scroll-mt-8 py-16 sm:py-24`}>
          <h2 className={`${heading} max-w-[24ch]`}>Start from the industry closest to yours</h2>
          <p className="text-muted mt-4 max-w-[64ch] text-base leading-7">
            The workflow stays the same. The products, suppliers, customers, wording and limits change with
            the trade.
          </p>
          <ul className="border-line-strong mt-10 border-t">
            {INDUSTRY_IDS.map((id) => (
              <li
                key={id}
                className="border-line grid gap-x-10 gap-y-1 border-b py-5 md:grid-cols-[4fr_9fr_auto] md:items-center"
              >
                <div>
                  <h3 className="text-base font-semibold">{INDUSTRIES[id].label}</h3>
                  <p className="text-muted leading-5">{INDUSTRIES[id].summary}</p>
                </div>
                <p className="leading-6">{INDUSTRIES[id].difference}</p>
                <Link
                  href={`/setup?industry=${id}`}
                  className={`${linkClass} mt-2 justify-self-start md:mt-0`}
                  aria-label={`Set up a ${INDUSTRIES[id].label.toLowerCase()} company`}
                >
                  Set up
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-10 max-w-[72ch] leading-6">
            {PRODUCT} covers the part of an ERP that moves goods: sales, inventory, purchasing, approvals and
            audit. Accounting, payroll and manufacturing are not included. Prices are in rupees and tax
            follows Indian GST.
          </p>
        </section>
      </main>

      <footer className="border-line border-t">
        <div className={`${container} text-muted flex flex-wrap items-center justify-between gap-4 py-8`}>
          <p>All companies, people and figures in the demo are made up.</p>
          <Link href="/setup" className={linkClass}>
            Set up your company
          </Link>
        </div>
      </footer>
    </>
  );
}
