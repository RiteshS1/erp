"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/components/ui/cn";
import { findRecords } from "@/modules/search/actions";
import type { NavGroup } from "./nav-config";

type Hit = { href: string; title: string; detail: string };

/** Command palette for screens, documents and products. */
export function QuickFind({ groups }: { groups: NavGroup[] }) {
  const router = useRouter();
  const listId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);
  const [q, setQ] = useState("");
  const [records, setRecords] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const needle = q.trim().toLowerCase();
  const screens: Hit[] = groups
    .flatMap((g) => g.items)
    .filter((i) => !needle || `${i.label} ${i.purpose}`.toLowerCase().includes(needle))
    .map((i) => ({ href: i.href, title: i.label, detail: i.purpose }));
  const hits = [...records, ...screens];

  function onType(value: string) {
    setQ(value);
    setActive(0);
    clearTimeout(timer.current);
    const request = ++latest.current;
    if (value.trim().length < 2) {
      setRecords([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      const found = await findRecords(value).catch(() => []);
      if (request !== latest.current) return; /* superseded by a later request */
      setRecords(found);
      setSearching(false);
    }, 200);
  }

  function open(hit: Hit | undefined) {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="border-line-strong text-muted hover:border-faint flex h-9 w-full max-w-sm items-center gap-2 rounded-md border px-3 text-left"
      >
        <Search size={16} strokeWidth={1.75} />
        <span className="flex-1 truncate">Find an order, product or screen</span>
        <kbd className="border-line bg-sunken hidden rounded border px-1.5 font-sans text-xs sm:block">
          ⌘K
        </kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={() => onType("")}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="bg-surface text-ink mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-lg shadow-xl"
      >
        <div className="flex items-center pl-5">
          <Search size={18} strokeWidth={1.75} className="text-faint shrink-0" />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={hits[active] ? `${listId}-${active}` : undefined}
            aria-label="Find"
            value={q}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const step = e.key === "ArrowDown" ? 1 : -1;
                if (hits.length) setActive((active + step + hits.length) % hits.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                open(hits[active]);
              }
            }}
            placeholder="Type an order number, product or screen"
            className="placeholder:text-faint h-14 w-full pr-5 pl-3 text-base outline-none"
          />
        </div>
        <ul id={listId} role="listbox" className="border-line max-h-[50vh] overflow-y-auto border-t p-2">
          {hits.map((h, i) => (
            <li
              key={h.href + h.title}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerMove={() => setActive(i)}
              onClick={() => open(h)}
              className={cn(
                "flex cursor-pointer items-baseline justify-between gap-4 rounded-md px-3 py-2",
                i === active && "bg-mark text-mark-ink",
              )}
            >
              <span className="font-medium whitespace-nowrap">{h.title}</span>
              <span className={cn("truncate text-[13px]", i !== active && "text-muted")}>{h.detail}</span>
            </li>
          ))}
          {hits.length === 0 && (
            <li className="text-muted px-3 py-6 text-center">
              {searching ? "Searching" : `Nothing matches “${q}”. Try part of a number or a product name.`}
            </li>
          )}
        </ul>
        <p className="border-line text-muted hidden gap-5 border-t px-5 py-2.5 text-xs sm:flex">
          <span>Up and down to choose</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </p>
      </dialog>
    </>
  );
}
