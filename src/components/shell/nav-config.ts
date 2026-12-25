import type { Permission } from "@/lib/rbac";

export type NavItem = { href: string; label: string; permission: Permission };
export type NavGroup = { label: string; items: NavItem[] };

/** The sidebar is data, filtered by the user's permissions at render time. */
export const NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/dashboard", label: "Dashboard", permission: "dashboard:view" }] },
  {
    label: "Sales",
    items: [{ href: "/sales/orders", label: "Sales orders", permission: "sales:view" }],
  },
  {
    label: "Inventory",
    items: [
      { href: "/inventory/stock", label: "Stock on hand", permission: "inventory:view" },
      { href: "/inventory/transfers", label: "Transfers", permission: "inventory:view" },
      { href: "/inventory/movements", label: "Movement ledger", permission: "inventory:view" },
    ],
  },
  {
    label: "Purchasing",
    items: [{ href: "/purchasing/orders", label: "Purchase orders", permission: "purchasing:view" }],
  },
  {
    label: "Master data",
    items: [
      { href: "/master/products", label: "Products", permission: "master:view" },
      { href: "/master/warehouses", label: "Warehouses", permission: "master:view" },
      { href: "/master/partners", label: "Customers & suppliers", permission: "master:view" },
      { href: "/master/channels", label: "Sales channels", permission: "master:view" },
    ],
  },
  { label: "Admin", items: [{ href: "/admin/audit", label: "Audit log", permission: "audit:view" }] },
];
