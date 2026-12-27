"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { hrefWith } from "@/lib/paging";
import { cn } from "./cn";
import { controlClass, Select } from "./form";

const TYPING_PAUSE_MS = 250;

/**
 * Search and filters for a list. Results follow the typing and every select applies at
 * once; the state lives in the URL. Without JavaScript it is an ordinary GET form.
 */
export function FilterBar({
  action,
  q = "",
  placeholder = "Search by product or SKU",
  selects = [],
  keep = {},
}: {
  action: string;
  q?: string;
  placeholder?: string;
  selects?: { name: string; label: string; value?: string; options: { value: string; label: string }[] }[];
  /** Parameters of other controls, such as the active tab. */
  keep?: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [text, setText] = useState(q);
  const [applied, setApplied] = useState(q);

  /* Adopt a query that changed elsewhere, but never overwrite what is being typed. */
  if (q !== applied) {
    setApplied(q);
    if (text.trim() === applied || !q) setText(q);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || target.closest("input, textarea, select, dialog"))
        return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
    };
  }, []);

  function apply(changes: Record<string, string | undefined>) {
    clearTimeout(timer.current);
    const values = Object.fromEntries(selects.map((s) => [s.name, s.value]));
    start(() =>
      router.replace(hrefWith(action, { ...keep, ...values, q: text.trim(), ...changes }), { scroll: false }),
    );
  }

  function type(value: string) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: value.trim() }), TYPING_PAUSE_MS);
  }

  function clearAll() {
    setText("");
    apply({ q: undefined, ...Object.fromEntries(selects.map((s) => [s.name, undefined])) });
    input.current?.focus();
  }

  const filtered = Boolean(text) || selects.some((s) => s.value);

  return (
    <form
      action={action}
      role="search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        apply({});
      }}
      className="border-line flex flex-wrap items-center gap-2 border-b px-4 py-3"
    >
      <div className="relative w-full sm:w-80">
        <span className="text-faint pointer-events-none absolute inset-y-0 left-3 grid place-items-center">
          {pending ? (
            <LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <Search size={16} strokeWidth={1.75} />
          )}
        </span>
        <input
          ref={input}
          name="q"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          maxLength={50}
          placeholder={placeholder}
          aria-label="Search"
          aria-keyshortcuts="/"
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            if (text) type("");
            else e.currentTarget.blur();
          }}
          className={cn(controlClass, "peer pr-10 pl-9")}
        />
        {text ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setText("");
              apply({ q: undefined });
              input.current?.focus();
            }}
            className="text-muted hover:bg-sunken hover:text-ink absolute top-1 right-1 grid size-7 place-items-center rounded"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        ) : (
          <kbd className="border-line text-faint pointer-events-none absolute top-2 right-2.5 hidden h-5 min-w-5 place-items-center rounded border px-1 font-sans text-xs peer-focus:hidden sm:grid">
            /
          </kbd>
        )}
      </div>
      {selects.map((s) => (
        <div key={s.name} className="min-w-36 flex-1 sm:max-w-56">
          <Select
            name={s.name}
            value={s.value ?? ""}
            onChange={(e) => apply({ [s.name]: e.target.value || undefined })}
            aria-label={s.label}
            className={cn(s.value && "border-ink! bg-sunken! font-medium")}
          >
            <option value="">{s.label}: all</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      {filtered && (
        <button
          type="button"
          onClick={clearAll}
          className="text-muted hover:text-ink h-9 px-2 underline underline-offset-4"
        >
          Clear filters
        </button>
      )}
    </form>
  );
}
