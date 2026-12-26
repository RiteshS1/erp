"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { Role } from "@/lib/rbac";
import { switchRoleAction } from "@/modules/company/actions";

type RoleOption = { id: Role; label: string; summary: string };

/** Account menu. In demo companies it also lets the visitor continue as another role. */
export function AccountMenu({
  name,
  email,
  role,
  roleLabel,
  roles,
  logout,
}: {
  name: string;
  email: string;
  role: Role;
  roleLabel: string;
  roles: RoleOption[];
  logout: () => Promise<void>;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function switchTo(next: Role) {
    start(async () => {
      const result = await switchRoleAction(next);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        aria-label={`Account: ${name}, ${roleLabel}`}
        className="hover:bg-sunken -mr-2 flex h-10 items-center gap-2 rounded-md px-2 text-left leading-tight"
      >
        <span>
          <span className="hidden font-medium sm:block" data-testid="current-user">
            {name}
          </span>
          <span className="sm:text-muted block text-[13px] sm:text-xs" data-testid="current-role">
            {roleLabel}
          </span>
        </span>
        <ChevronDown size={16} strokeWidth={1.75} className="text-faint" />
      </button>
      <div
        id="account-menu"
        popover="auto"
        className="border-line bg-surface text-ink fixed inset-auto top-14 right-2 m-0 max-h-[calc(100dvh-4rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border shadow-lg md:right-6"
      >
        <div className="px-4 pt-4 pb-3">
          <p className="font-semibold">{name}</p>
          <p className="text-muted text-[13px] break-all">{email}</p>
        </div>
        {roles.length > 0 && (
          <div className="border-line border-t p-2">
            <h2 className="text-muted px-2 pt-1 pb-1.5 text-[13px]">See the company as</h2>
            <ul>
              {roles.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    disabled={pending}
                    aria-current={r.id === role ? "true" : undefined}
                    onClick={() => r.id !== role && switchTo(r.id)}
                    className={cn(
                      "hover:bg-sunken flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left leading-5 disabled:opacity-60",
                      r.id === role && "bg-sunken",
                    )}
                  >
                    <span className="flex-1">
                      <span className="block font-medium">{r.label}</span>
                      <span className="text-muted block text-xs leading-4">{r.summary}</span>
                    </span>
                    {r.id === role && <Check size={16} strokeWidth={2} className="mt-0.5" />}
                  </button>
                </li>
              ))}
            </ul>
            {error && (
              <p role="alert" className="text-bad px-2 pt-2">
                {error}
              </p>
            )}
          </div>
        )}
        <form action={logout} className="border-line border-t p-3">
          <button type="submit" className={buttonClass("secondary", "sm", "w-full")}>
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}
