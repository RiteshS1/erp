"use client";

import { useState } from "react";
import { RoleArt } from "@/components/art/role-art";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/rbac";
import { ROLE_STORIES } from "@/lib/role-stories";

/** Role picker with the story, tasks and limits of the selected role. */
export function RoleExplorer() {
  const [role, setRole] = useState<Role>("warehouse");
  const story = ROLE_STORIES[role];
  return (
    <div className="border-ink bg-surface border-[3px]">
      <div
        className="border-ink bg-ink grid grid-cols-2 gap-[3px] border-b-[3px] sm:grid-cols-4 lg:grid-cols-7"
        role="group"
        aria-label="Roles"
      >
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={r === role}
            onClick={() => setRole(r)}
            className={cn(
              "flex flex-col items-center gap-2 px-2 pt-4 pb-3 transition-colors duration-150 last:col-span-2 focus-visible:-outline-offset-4 sm:last:col-span-1",
              r === role ? "bg-mark text-mark-ink font-semibold" : "bg-surface hover:bg-sunken",
            )}
          >
            <RoleArt role={r} className="h-16" />
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      <div className="grid gap-x-12 gap-y-8 p-5 sm:p-8 lg:min-h-72 lg:grid-cols-2">
        <div>
          <p className="text-xl leading-8">{story.story}</p>
          <p className="text-muted mt-4 text-base leading-6">{story.limits}</p>
          <ButtonLink href={`/setup?role=${role}`} className="mt-6">
            Set up a company as {ROLE_LABEL[role].toLowerCase()}
          </ButtonLink>
        </div>
        <ul className="border-line-strong self-start border-t">
          {story.tasks.map((t) => (
            <li key={t.label} className="border-line-strong border-b py-3">
              <p className="text-base font-semibold">{t.label}</p>
              <p className="text-muted leading-5">{t.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
