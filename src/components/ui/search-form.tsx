import { Input, Select } from "./form";

/** A plain GET form: filters live in the URL, work without JavaScript, and are bookmarkable. */
export function FilterBar({
  action,
  q,
  selects = [],
  hidden = {},
}: {
  action: string;
  q?: string;
  selects?: { name: string; label: string; value?: string; options: { value: string; label: string }[] }[];
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} className="border-line flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
      <Input
        name="q"
        defaultValue={q}
        placeholder="Search SKU or product…"
        className="w-64"
        aria-label="Search"
      />
      {selects.map((s) => (
        <div key={s.name} className="w-56">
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
      <button
        type="submit"
        className="border-line-strong bg-surface hover:bg-sunken h-9 rounded-md border px-3 text-sm"
      >
        Apply
      </button>
    </form>
  );
}
