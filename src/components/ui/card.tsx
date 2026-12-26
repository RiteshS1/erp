import { ArrowLeft, ChevronDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GUIDES, type GuideId } from "@/lib/guides";
import { cn } from "./cn";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("border-line bg-surface overflow-hidden rounded-lg border", className)}>
      {children}
    </div>
  );
}

export function CardHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="border-line flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2">
      <h2 className="font-semibold">{title}</h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
  guide,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** The list this page belongs to, so there is always a way back up. */
  back?: { href: string; label: string };
  guide?: GuideId;
}) {
  return (
    <header className="mb-6">
      {back && (
        <Link
          href={back.href}
          className="text-muted hover:text-ink mb-2 inline-flex items-center gap-1.5 text-[13px]"
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl leading-8 font-semibold font-stretch-semi-expanded">{title}</h1>
          {description && <p className="text-muted mt-1">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {guide && <Guide id={guide} />}
    </header>
  );
}

/** <details> gives us an accessible, no-JavaScript disclosure for free. */
function Guide({ id }: { id: GuideId }) {
  return (
    <details className="group mt-3">
      <summary className="text-muted hover:text-ink inline-flex cursor-pointer list-none items-center gap-1 text-[13px] [&::-webkit-details-marker]:hidden">
        How this works
        <ChevronDown
          size={16}
          strokeWidth={1.5}
          className="transition-transform duration-150 group-open:rotate-180"
        />
      </summary>
      <ul className="border-line mt-2 flex max-w-[72ch] list-disc flex-col gap-1.5 pl-5 leading-5">
        {GUIDES[id].map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </details>
  );
}

/** Label/value pairs beside a document. */
export function Facts({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col gap-3 p-4">{children}</dl>;
}
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
