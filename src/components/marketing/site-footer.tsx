import Link from "next/link";
import { IndustryArt } from "@/components/art/industry-art";
import { PRODUCT } from "@/lib/brand";
import { INDUSTRIES, INDUSTRY_IDS } from "@/lib/industries";
import { ROLE_LABEL, ROLES } from "@/lib/rbac";

const SECTIONS = [
  { href: "/#why", label: "Why companies use an ERP" },
  { href: "/#tour", label: "Inside the app" },
  { href: "/#roles", label: "Seven roles" },
  { href: "/#built", label: "How it is built" },
  { href: "/#questions", label: "Questions" },
];

const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

/**
 * Footer of the public pages: the warehouse seen from the street, above the links. Its five
 * loading doors carry the letters of the product name, and each opens one industry template.
 */
export function SiteFooter() {
  return (
    <footer className="overflow-x-clip pt-16 sm:pt-20">
      <div className={container}>
        <h2 className="text-3xl leading-10 font-semibold font-stretch-semi-expanded">
          Pick a door to start with
        </h2>
        <p className="text-muted mt-2 text-base leading-7">
          Behind each one is a company from a different industry.
        </p>
      </div>
      <div className="border-ink bg-mark mt-10 border-t-[14px]">
        <ul className={`${container} grid grid-cols-5 gap-2 pt-6 sm:gap-5 sm:pt-8`}>
          {INDUSTRY_IDS.map((id, i) => (
            <li key={id}>
              <Door industry={id} letter={[...PRODUCT.toUpperCase()][i]} />
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-ink text-white">
        <div className={`${container} grid gap-x-12 gap-y-10 pt-12 pb-10 md:grid-cols-[5fr_3fr_4fr]`}>
          <div className="max-w-[48ch]">
            <p className="text-xl leading-7 font-semibold">
              Kanri (<span lang="ja">管理</span>) is the Japanese word for management.
            </p>
            <p className="text-line-strong mt-3 leading-6">
              {PRODUCT} is a customisable ERP for companies that buy, store and sell goods. Prices are in
              rupees and tax follows Indian GST.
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
          <Links title="Understand" links={SECTIONS} />
          <Links
            title="Try a role"
            links={ROLES.map((r) => ({ href: `/setup?role=${r}`, label: ROLE_LABEL[r] }))}
            className="grid grid-cols-2 gap-x-6"
          />
        </div>
        <p className={`${container} text-line-strong pb-8 text-[13px]`}>
          All companies, people and figures in the demo are made up.
        </p>
      </div>
    </footer>
  );
}

/** A loading door. Its shutter rolls up on hover and focus to show the goods inside. */
function Door({ industry, letter }: { industry: (typeof INDUSTRY_IDS)[number]; letter: string }) {
  return (
    <Link href={`/setup?industry=${industry}`} className="group block outline-offset-4">
      <span className="text-mark-ink flex min-h-10 items-end pb-2 text-[11px] leading-[14px] font-semibold sm:text-base sm:leading-5">
        {INDUSTRIES[industry].label}
      </span>
      <span
        aria-hidden="true"
        className="border-ink bg-canvas relative block h-28 overflow-hidden border-[3px] border-b-0 sm:h-52 lg:h-64"
      >
        <IndustryArt industry={industry} className="absolute inset-x-[8%] bottom-0 w-[84%]" />
        <span className="shutter bg-surface border-ink ease-out-quick absolute inset-0 flex items-center justify-center border-b-[6px] transition-transform duration-500 group-hover:-translate-y-[86%] group-focus-visible:-translate-y-[86%]">
          <span className="text-ink text-5xl leading-none font-bold font-stretch-expanded sm:text-[7.5rem] lg:text-[10rem]">
            {letter}
          </span>
        </span>
      </span>
    </Link>
  );
}

function Links({
  title,
  links,
  className,
}: {
  title: string;
  links: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <ul className={`mt-3 ${className ?? ""}`}>
        {links.map((l) => (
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
  );
}
