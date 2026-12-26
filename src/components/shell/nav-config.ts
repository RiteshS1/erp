import type { Permission } from "@/lib/rbac";

/** Icons are names, not components, so this file stays plain data (E2E tests import it too). */
export type NavIcon =
  | "today"
  | "help"
  | "salesOrder"
  | "stock"
  | "transfer"
  | "ledger"
  | "purchaseOrder"
  | "product"
  | "warehouse"
  | "partner"
  | "channel"
  | "audit";
export type NavItem = {
  href: string;
  label: string;
  /** Shown in search results, so people can find a screen by what they want to do. */
  purpose: string;
  icon: NavIcon;
  permission: Permission;
};
export type NavGroup = { label: string; items: NavItem[] };

/**
 * The sidebar is data, filtered by the user's permissions at render time.
 * Groups are named after the job (sell, store, buy), in the order goods and money flow.
 */
export const NAV: NavGroup[] = [
  {
    label: "Start",
    items: [
      {
        href: "/dashboard",
        label: "Today",
        purpose: "What is waiting and how sales are going",
        icon: "today",
        permission: "dashboard:view",
      },
      {
        href: "/help",
        label: "How it works",
        purpose: "The three workflows and every term explained",
        icon: "help",
        permission: "dashboard:view",
      },
    ],
  },
  {
    label: "Sell",
    items: [
      {
        href: "/sales/orders",
        label: "Sales orders",
        purpose: "Confirm, pack and ship customer orders",
        icon: "salesOrder",
        permission: "sales:view",
      },
    ],
  },
  {
    label: "Store",
    items: [
      {
        href: "/inventory/stock",
        label: "Stock on hand",
        purpose: "What is where, and what expires soon",
        icon: "stock",
        permission: "inventory:view",
      },
      {
        href: "/inventory/transfers",
        label: "Transfers",
        purpose: "Move goods between warehouses",
        icon: "transfer",
        permission: "inventory:view",
      },
      {
        href: "/inventory/movements",
        label: "Stock ledger",
        purpose: "Every unit in or out, and why",
        icon: "ledger",
        permission: "inventory:view",
      },
    ],
  },
  {
    label: "Buy",
    items: [
      {
        href: "/purchasing/orders",
        label: "Purchase orders",
        purpose: "Order from suppliers, approve and receive",
        icon: "purchaseOrder",
        permission: "purchasing:view",
      },
    ],
  },
  {
    label: "Set up",
    items: [
      {
        href: "/master/products",
        label: "Products",
        purpose: "Prices, tax rates and pack sizes",
        icon: "product",
        permission: "master:view",
      },
      {
        href: "/master/warehouses",
        label: "Warehouses",
        purpose: "Locations and their tax state",
        icon: "warehouse",
        permission: "master:view",
      },
      {
        href: "/master/partners",
        label: "Customers & suppliers",
        purpose: "Who you trade with, and on what terms",
        icon: "partner",
        permission: "master:view",
      },
      {
        href: "/master/channels",
        label: "Sales channels",
        purpose: "Where orders come from",
        icon: "channel",
        permission: "master:view",
      },
    ],
  },
  {
    label: "Control",
    items: [
      {
        href: "/admin/audit",
        label: "Audit log",
        purpose: "Who changed what, and when",
        icon: "audit",
        permission: "audit:view",
      },
    ],
  },
];
