"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/rbac";
import type { ActionResult } from "@/lib/errors";

/** One-click entry into a demo company as any of its roles. */
export function RoleButtons({
  roles,
  enter,
}: {
  roles: { id: Role; label: string }[];
  enter: (role: Role) => Promise<ActionResult>;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        {roles.map((r) => (
          <Button
            key={r.id}
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const result = await enter(r.id);
                if (result && !result.ok) setError(result.error);
              })
            }
          >
            {r.label}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-bad mt-3">
          {error}
        </p>
      )}
    </>
  );
}
