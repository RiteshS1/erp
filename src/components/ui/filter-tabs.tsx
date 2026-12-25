import Link from "next/link";
import { cn } from "./cn";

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
  options: { value?: string; label: string }[];
  keep?: Record<string, string | undefined>;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(keep)) if (v) qs.set(k, v);
        if (o.value) qs.set(param, o.value);
        const active = (current ?? "") === (o.value ?? "");
        return (
          <Link
            key={o.label}
            href={`${basePath}${qs.size ? `?${qs}` : ""}`}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium",
              active ? "bg-ink text-white" : "text-muted hover:bg-sunken hover:text-ink",
            )}
          >
            {o.label}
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
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    return `${basePath}${qs.size ? `?${qs}` : ""}`;
  };
  return (
    <div className="border-line text-muted flex items-center justify-between border-t px-3 py-2.5 text-xs">
      <span>
        {total.toLocaleString("en-IN")} records · page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link className="hover:text-ink" href={href(page - 1)}>
            ← Previous
          </Link>
        )}
        {page < pages && (
          <Link className="hover:text-ink" href={href(page + 1)}>
            Next →
          </Link>
        )}
      </div>
    </div>
  );
}
