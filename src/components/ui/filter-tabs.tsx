import Link from "next/link";
import { formatQty } from "@/lib/format";
import { hrefWith } from "@/lib/paging";
import { cn } from "./cn";

/** Filters backed by the query string, so that filtered views can be shared. */
export function FilterTabs({
  basePath,
  param,
  current,
  options,
  keep = {},
}: {
  basePath: string;
  param: string;
  current?: string;
  options: { value?: string; label: string; count?: number }[];
  keep?: Record<string, string | undefined>;
}) {
  return (
    <div className="border-line flex gap-1 overflow-x-auto border-b px-2">
      {options.map((o) => {
        const active = (current ?? "") === (o.value ?? "");
        return (
          <Link
            key={o.label}
            href={hrefWith(basePath, { ...keep, [param]: o.value })}
            aria-current={active ? "true" : undefined}
            className={cn(
              "border-b-[3px] px-2.5 pt-3 pb-2.5 whitespace-nowrap",
              active ? "border-mark text-ink font-medium" : "text-muted hover:text-ink border-transparent",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className="text-faint ml-1.5 text-xs font-normal tabular-nums">{formatQty(o.count)}</span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
