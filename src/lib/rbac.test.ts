import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, can } from "./rbac";

describe("rbac", () => {
  it("admin can do everything", () => {
    for (const p of PERMISSIONS) expect(can("admin", p)).toBe(true);
  });

  it("denies when there is no role", () => {
    expect(can(null, "dashboard:view")).toBe(false);
  });

  it("separates duties: purchasing can raise POs but not approve them", () => {
    expect(can("purchasing", "purchasing:create")).toBe(true);
    expect(can("purchasing", "purchasing:approve")).toBe(false);
  });

  it("viewer is read-only", () => {
    const writes = PERMISSIONS.filter((p) => !p.endsWith(":view"));
    for (const p of writes) expect(can("viewer", p)).toBe(false);
  });

  it("every role can see the dashboard", () => {
    for (const r of ROLES) expect(can(r, "dashboard:view")).toBe(true);
  });
});
