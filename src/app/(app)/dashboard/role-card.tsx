"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { RoleArt } from "@/components/art/role-art";
import { ROLE_LABEL, type Role } from "@/lib/rbac";
import { ROLE_STORIES } from "@/lib/role-stories";

const key = (role: Role) => `role-card-closed:${role}`;
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** What the current role is for and where to start. Stays closed once a user has closed it. */
export function RoleCard({ role, company }: { role: Role; company: string }) {
  const closed = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key(role)) === "1",
    () => false,
  );
  const story = ROLE_STORIES[role];

  return (
    <details
      open={!closed}
      onToggle={(e) => localStorage.setItem(key(role), e.currentTarget.open ? "0" : "1")}
      className="border-line bg-surface group overflow-hidden rounded-lg border"
    >
      <summary className="hover:bg-canvas flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
        <h2 className="font-semibold">
          Your role: {ROLE_LABEL[role].toLowerCase()} at {company}
        </h2>
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          className="text-faint shrink-0 transition-transform duration-150 group-open:rotate-180"
        />
      </summary>
      <div className="border-line grid border-t lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="p-4 lg:pr-8">
          <RoleArt role={role} className="mb-4 h-24" />
          <p className="text-base leading-6">{story.story}</p>
          <p className="text-muted mt-3 leading-5">{story.limits}</p>
        </div>
        <ul className="border-line border-t lg:border-t-0 lg:border-l">
          {story.tasks.map((t) => (
            <li key={t.label} className="border-line border-b last:border-b-0">
              <Link href={t.href} className="hover:bg-canvas flex items-center gap-4 px-4 py-2.5">
                <span className="min-w-0 flex-1 leading-5">
                  <span className="block font-medium">{t.label}</span>
                  <span className="text-muted block text-[13px]">{t.detail}</span>
                </span>
                <ChevronRight size={16} strokeWidth={1.75} className="text-faint shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
