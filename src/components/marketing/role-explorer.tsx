"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/rbac";
import { ROLE_STORIES } from "@/lib/role-stories";

/** Role list with the story, tasks and limits of the selected role. */
export function RoleExplorer() {
  const [role, setRole] = useState<Role>("warehouse");
  const story = ROLE_STORIES[role];
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-12">
      <div className="flex flex-wrap gap-1 md:flex-col" role="group" aria-label="Roles">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={r === role}
            onClick={() => setRole(r)}
            className={cn(
              "shrink-0 rounded-md px-3 py-2 text-left text-base transition-colors duration-150",
              r === role
                ? "bg-mark text-mark-ink font-semibold"
                : "text-muted hover:bg-sunken hover:text-ink",
            )}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      <div className="md:min-h-96">
        <p className="max-w-[56ch] text-xl leading-8">{story.story}</p>
        <ul className="mt-8 grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {story.tasks.map((t) => (
            <li key={t.label}>
              <p className="text-base font-semibold">{t.label}</p>
              <p className="text-muted mt-0.5 leading-5">{t.detail}</p>
            </li>
          ))}
        </ul>
        <p className="border-line text-muted mt-8 max-w-[64ch] border-t pt-5 leading-6">{story.limits}</p>
        <ButtonLink href={`/setup?role=${role}`} variant="secondary" className="mt-6">
          Set up a company as {ROLE_LABEL[role].toLowerCase()}
        </ButtonLink>
      </div>
    </div>
  );
}
