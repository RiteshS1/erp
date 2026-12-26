import { brandVariables, monogram } from "@/lib/theme";
import { getCurrentCompany } from "@/server/session";

/** Company initials on its brand colour. */
export function CompanyMark({ name, className = "size-8 text-sm" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`bg-mark text-mark-ink grid shrink-0 place-items-center rounded-md font-semibold ${className}`}
    >
      {monogram(name)}
    </span>
  );
}

/** Company name and mark for the application shell. */
export async function CompanyBrand() {
  const company = await getCurrentCompany();
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <CompanyMark name={company.name} />
      <span className="truncate text-base font-semibold" data-testid="company-name">
        {company.name}
      </span>
    </span>
  );
}

/**
 * Applies the company's brand colour to the `mark` tokens. The value is restricted to
 * #rrggbb by validation and by a CHECK constraint, so it is safe to inline.
 */
export async function BrandStyle() {
  const { brandColor } = await getCurrentCompany();
  const css = Object.entries(brandVariables(brandColor))
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return <style>{`:root{${css}}`}</style>;
}
