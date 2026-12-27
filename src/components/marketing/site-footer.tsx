import Link from "next/link";
import { PRODUCT } from "@/lib/brand";
import { INDUSTRIES, INDUSTRY_IDS } from "@/lib/industries";
import { ROLE_LABEL, ROLES } from "@/lib/rbac";

const COLUMNS = [
  {
    title: "Understand",
    links: [
      { href: "/#why", label: "Why companies use an ERP" },
      { href: "/#tour", label: "Inside the app" },
      { href: "/#built", label: "How it is built" },
      { href: "/#questions", label: "Questions" },
    ],
  },
  {
    title: "Try an industry",
    links: INDUSTRY_IDS.map((id) => ({ href: `/setup?industry=${id}`, label: INDUSTRIES[id].label })),
  },
  {
    title: "Try a role",
    links: ROLES.map((r) => ({ href: `/setup?role=${r}`, label: ROLE_LABEL[r] })),
  },
];

/** Footer of the public pages: links above a closed shutter with the painted name. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-white [--shutter-seam:rgb(0_0_0/0.55)]">
      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-x-8 gap-y-10 px-5 pt-14 pb-12 sm:px-8 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-[40ch] lg:col-span-1">
          <p className="text-xl leading-7 font-semibold">
            A godown is a warehouse, in the English spoken across India and much of Asia.
          </p>
          <p className="text-line-strong mt-3 leading-6">
            {PRODUCT} is a customisable ERP for companies that buy, store and sell goods. Prices are in rupees
            and tax follows Indian GST.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
            <Link
              href="/setup"
              className="bg-mark text-mark-ink rounded-md px-4 py-2 font-medium outline-white hover:bg-white"
            >
              Set up your company
            </Link>
            <Link href="/login" className="py-2 font-medium underline underline-offset-4 outline-white">
              Open the sample company
            </Link>
          </div>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-semibold">{c.title}</h2>
            <ul className="mt-3">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-line-strong block py-1 leading-5 outline-white hover:text-white hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="relative overflow-hidden bg-[#303237]" aria-hidden="true">
        <svg viewBox="0 0 1200 230" className="fill-mark block w-full">
          <text
            x="600"
            y="186"
            textAnchor="middle"
            textLength="1090"
            lengthAdjust="spacingAndGlyphs"
            className="text-[220px] font-semibold font-stretch-expanded"
          >
            {PRODUCT}
          </text>
        </svg>
        <div className="shutter absolute inset-0" />
      </div>
      <p className="text-line-strong mx-auto w-full max-w-[1200px] px-5 py-5 text-[13px] sm:px-8">
        All companies, people and figures in the demo are made up.
      </p>
    </footer>
  );
}
