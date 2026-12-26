import Link from "next/link";
import { formatQty } from "@/lib/format";
import { cn } from "./cn";

function hrefWith(basePath: string, params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  return `${basePath}${qs.size ? `?${qs}` : ""}`;
}

/** URL-driven filters: the state lives in ?status=..., so filtered views are shareable links. */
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
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const href = (p: number) => hrefWith(basePath, { ...params, page: p > 1 ? String(p) : undefined });
  const link = "border-line-strong hover:bg-sunken rounded-md border px-3 py-1";
  return (
    <div className="border-line text-muted flex items-center justify-between border-t px-4 py-2.5 text-[13px]">
      <span className="tabular-nums">
        {formatQty((page - 1) * pageSize + 1)} to {formatQty(Math.min(page * pageSize, total))} of{" "}
        {formatQty(total)}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link className={link} href={href(page - 1)}>
            Previous
          </Link>
        )}
        {page < pages && (
          <Link className={link} href={href(page + 1)}>
            Next
          </Link>
        )}
      </div>
    </div>
  );
}
