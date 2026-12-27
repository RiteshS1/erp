export const PAGE_SIZES = [25, 50, 100] as const;
export type Paging = { page: number; pageSize: number };

type SearchParams = Record<string, string | string[] | undefined>;

/** Page number and size from the query string. Unknown sizes fall back to the default. */
export function parsePaging(sp: SearchParams): Paging {
  const page = Math.trunc(Number(sp.page));
  const size = Number(sp.size);
  return {
    page: page >= 1 && page <= 100_000 ? page : 1,
    pageSize: PAGE_SIZES.find((s) => s === size) ?? PAGE_SIZES[0],
  };
}

/** A trimmed single value, or undefined when it is missing or empty. */
export function textParam(value: string | string[] | undefined, max = 50): string | undefined {
  return typeof value === "string" ? value.trim().slice(0, max) || undefined : undefined;
}

/** An identifier from the query string; malformed values are ignored. */
export function idParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
    ? value
    : undefined;
}

/**
 * Page numbers to offer: the first, the last and the neighbours of the current page. Gaps
 * are null; a gap of a single page is filled in.
 */
export function pageWindow(page: number, pages: number): (number | null)[] {
  const shown = [1, page - 1, page, page + 1, pages].filter((p) => p >= 1 && p <= pages);
  const sorted = [...new Set(shown)].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  for (const p of sorted) {
    const last = out.at(-1);
    if (last && p - last === 2) out.push(p - 1);
    else if (last && p - last > 2) out.push(null);
    out.push(p);
  }
  return out;
}

/** Path with the parameters that have a value. */
export function hrefWith(path: string, params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  return `${path}${qs.size ? `?${qs}` : ""}`;
}
