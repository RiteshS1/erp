/**
 * Role-Based Access Control.
 *
 * Roles map to PERMISSIONS, and code only ever checks permissions — never roles.
 * `if (role === "admin" || role === "ops_manager" ...)` scattered across 200 files
 * is unmaintainable; when the business invents a new role you edit ONE table here.
 */
export const ROLES = [
  "admin",
  "ops_manager",
  "warehouse",
  "sales",
  "purchasing",
  "finance",
  "viewer",
] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  ops_manager: "Operations manager",
  warehouse: "Warehouse",
  sales: "Sales",
  purchasing: "Purchasing",
  finance: "Finance",
  viewer: "Viewer",
};

export const PERMISSIONS = [
  "dashboard:view",
  "master:view",
  "master:edit",
  "inventory:view",
  "inventory:adjust",
  "inventory:transfer",
  "sales:view",
  "sales:create",
  "sales:fulfil",
  "purchasing:view",
  "purchasing:create",
  "purchasing:approve",
  "purchasing:receive",
  "finance:view",
  "audit:view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL = new Set<Permission>(PERMISSIONS);

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  admin: ALL,
  ops_manager: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "master:edit",
    "inventory:view",
    "inventory:adjust",
    "inventory:transfer",
    "sales:view",
    "sales:create",
    "sales:fulfil",
    "purchasing:view",
    "purchasing:create",
    "purchasing:approve",
    "purchasing:receive",
    "finance:view",
    "audit:view",
  ]),
  warehouse: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "inventory:view",
    "inventory:adjust",
    "inventory:transfer",
    "sales:view",
    "sales:fulfil",
    "purchasing:view",
    "purchasing:receive",
  ]),
  sales: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "inventory:view",
    "sales:view",
    "sales:create",
  ]),
  purchasing: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "inventory:view",
    "purchasing:view",
    "purchasing:create",
  ]),
  finance: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "inventory:view",
    "sales:view",
    "purchasing:view",
    "purchasing:approve",
    "finance:view",
    "audit:view",
  ]),
  viewer: new Set<Permission>([
    "dashboard:view",
    "master:view",
    "inventory:view",
    "sales:view",
    "purchasing:view",
  ]),
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/** POs at or above this value (₹1,00,000) need a second person to approve. */
export const PO_APPROVAL_THRESHOLD_MINOR = 1_00_000_00;
