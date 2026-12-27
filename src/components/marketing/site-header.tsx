import Link from "next/link";
import { Logo } from "@/components/shell/logo";
import { ButtonLink } from "@/components/ui/button";

const SECTIONS = [
  { href: "/#why", label: "Why an ERP" },
  { href: "/#tour", label: "Inside the app" },
  { href: "/#roles", label: "Roles" },
  { href: "/#questions", label: "Questions" },
];

/** Header of the public pages. */
export function SiteHeader({ setup = true }: { setup?: boolean }) {
  return (
    <header className="bg-surface border-line border-b">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Site">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="text-muted hover:text-ink hidden rounded-md px-3 py-2 md:block"
            >
              {s.label}
            </Link>
          ))}
          <Link href="/login" className="hover:bg-sunken rounded-md px-3 py-2 font-medium whitespace-nowrap">
            Sign in
          </Link>
          {setup && (
            <span className="hidden sm:block">
              <ButtonLink href="/setup">Set up your company</ButtonLink>
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
