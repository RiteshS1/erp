/**
 * Role-based access control.
 *
 * Roles map to permissions, and application code checks permissions only, never roles.
 * Introducing or changing a role is an edit to this table.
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
  "audit:view",
  "company:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL = new Set<Permission>(PERMISSIONS);

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  admin: ALL,
  ops_manager: new Set<Permission>([
    "dashboard:view",
    "master:view",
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

/** Permissions in plain words, for the access table on the help page. */
export const PERMISSION_LABEL: Record<Permission, string> = {
  "dashboard:view": "See the Today screen",
  "sales:view": "See sales orders",
  "sales:create": "Create, confirm and cancel orders",
  "sales:fulfil": "Pack, ship and deliver orders",
  "inventory:view": "See stock and movements",
  "inventory:transfer": "Move stock between warehouses",
  "inventory:adjust": "Correct stock counts",
  "purchasing:view": "See purchase orders",
  "purchasing:create": "Raise purchase orders",
  "purchasing:approve": "Approve large purchases",
  "purchasing:receive": "Receive deliveries",
  "master:view": "See products, customers and suppliers",
  "audit:view": "See the audit log",
  "company:manage": "Change company settings",
};
