"use client";

import { Menu, X } from "lucide-react";
import { useRef } from "react";
import { Logo } from "./logo";
import type { NavGroup } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

/** Below the md breakpoint the sidebar is hidden, so the same navigation opens as a drawer. */
export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="hover:bg-sunken -ml-2 grid size-10 place-items-center rounded-md"
      >
        <Menu size={20} strokeWidth={1.75} />
        <span className="sr-only">Open menu</span>
      </button>
      <dialog
        ref={ref}
        // Following a link, or tapping the backdrop, closes the drawer.
        onClick={(e) => {
          if (e.target === ref.current || (e.target as HTMLElement).closest("a")) ref.current?.close();
        }}
        className="bg-surface text-ink m-0 h-dvh max-h-none w-72 max-w-[85vw]"
      >
        <div className="flex h-14 items-center justify-between px-5">
          <Logo />
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="hover:bg-sunken -mr-2 grid size-10 place-items-center rounded-md"
          >
            <X size={20} strokeWidth={1.75} />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <div className="pt-3">
          <SidebarNav groups={groups} />
        </div>
      </dialog>
    </>
  );
}
