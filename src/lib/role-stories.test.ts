import { describe, expect, it } from "vitest";
import { NAV } from "@/components/shell/nav-config";
import { can, PERMISSIONS, ROLES, PERMISSION_LABEL, type Permission } from "./rbac";
import { ROLE_STORIES } from "./role-stories";

/** Screens outside the sidebar, with the permission each one requires. */
const SUBPAGES: Record<string, Permission> = {
  "/sales/orders/new": "sales:create",
  "/purchasing/orders/new": "purchasing:create",
  "/inventory/adjust": "inventory:adjust",
};

describe("role stories", () => {
  it.each(ROLES)("%s is only sent to screens it may open", (role) => {
    for (const task of ROLE_STORIES[role].tasks) {
      const path = task.href.split("?")[0];
      const permission =
        SUBPAGES[path] ?? NAV.flatMap((g) => g.items).find((i) => i.href === path)?.permission;
      expect(permission, path).toBeDefined();
      expect(can(role, permission!), `${role} -> ${path}`).toBe(true);
    }
  });

  it("describes every permission", () => {
    expect(Object.keys(PERMISSION_LABEL).sort()).toEqual([...PERMISSIONS].sort());
  });
});
