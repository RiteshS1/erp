import { Button } from "./button";
import { Input, Select } from "./form";

/** A plain GET form: filters live in the URL, work without JavaScript, and are bookmarkable. */
export function FilterBar({
  action,
  q,
  placeholder = "SKU or product",
  selects = [],
  hidden = {},
}: {
  action: string;
  q?: string;
  placeholder?: string;
  selects?: { name: string; label: string; value?: string; options: { value: string; label: string }[] }[];
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} className="border-line flex flex-wrap items-center gap-2 border-b px-4 py-3">
      {/* Fixed-width wrappers: the base control is w-full, so the container sets the width. */}
      <div className="w-full sm:w-64">
        <Input name="q" type="search" defaultValue={q} placeholder={placeholder} aria-label="Search" />
      </div>
      {selects.map((s) => (
        <div key={s.name} className="w-full sm:w-56">
          <Select name={s.name} defaultValue={s.value ?? ""} aria-label={s.label}>
            <option value="">{s.label}: all</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
      {Object.entries(hidden).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <Button type="submit" variant="secondary">
        Apply
      </Button>
    </form>
  );
}
