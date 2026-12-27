import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatQty } from "@/lib/format";
import { hrefWith, PAGE_SIZES, pageWindow } from "@/lib/paging";
import { cn } from "./cn";

const cell = "grid h-9 min-w-9 place-items-center rounded-md px-2 tabular-nums";

/** Range, page size and page numbers below a list. Every state is a link that can be shared. */
export function Pagination({
  basePath,
  page,
  pageSize,
  total,
  params,
}: {
  basePath: string;
  page: number;
  pageSize: number;
  total: number;
  params: Record<string, string | undefined>;
}) {
  if (total === 0) return null;
  const pages = Math.ceil(total / pageSize);
  const href = (p: number, size = pageSize) =>
    hrefWith(basePath, {
      ...params,
      size: size === PAGE_SIZES[0] ? undefined : String(size),
      page: p > 1 ? String(p) : undefined,
    });

  return (
    <div className="border-line flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t px-4 py-2 text-[13px]">
      <p className="text-muted tabular-nums">
        Showing {formatQty((page - 1) * pageSize + 1)} to {formatQty(Math.min(page * pageSize, total))} of{" "}
        <span className="text-ink font-medium">{formatQty(total)}</span>
      </p>
      {total > PAGE_SIZES[0] && (
        <div
          className="text-muted flex items-center gap-1 sm:ml-auto"
          role="group"
          aria-label="Rows per page"
        >
          <span className="mr-1">Rows</span>
          {PAGE_SIZES.map((s) => (
            <Link
              key={s}
              href={href(1, s)}
              scroll={false}
              aria-current={s === pageSize ? "true" : undefined}
              className={cn(cell, s === pageSize ? "bg-sunken text-ink font-medium" : "hover:bg-sunken")}
            >
              {s}
            </Link>
          ))}
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-1">
          <Step label="Previous page" href={page > 1 ? href(page - 1) : undefined}>
            <ChevronLeft size={16} strokeWidth={1.75} />
          </Step>
          {pageWindow(page, pages).map((p, i) =>
            p === null ? (
              <span key={`gap-${i}`} className="text-faint w-5 text-center" aria-hidden="true">
                …
              </span>
            ) : (
              <Link
                key={p}
                href={href(p)}
                aria-label={`Page ${p}`}
                aria-current={p === page ? "page" : undefined}
                className={cn(cell, p === page ? "bg-mark text-mark-ink font-semibold" : "hover:bg-sunken")}
              >
                {p}
              </Link>
            ),
          )}
          <Step label="Next page" href={page < pages ? href(page + 1) : undefined}>
            <ChevronRight size={16} strokeWidth={1.75} />
          </Step>
        </nav>
      )}
    </div>
  );
}

/** Kept in place when unavailable, so the page numbers do not move under the pointer. */
function Step({ label, href, children }: { label: string; href?: string; children: ReactNode }) {
  if (!href)
    return (
      <span className={cn(cell, "text-line-strong")} aria-hidden="true">
        {children}
      </span>
    );
  return (
    <Link href={href} aria-label={label} className={cn(cell, "hover:bg-sunken")}>
      {children}
    </Link>
  );
}
