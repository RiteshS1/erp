import type { Role } from "@/lib/rbac";

/** Aurora Consumer Goods, the fictional sample company loaded by the seed. */
export const SAMPLE_COMPANY = { slug: "aurora", name: "Aurora Consumer Goods" } as const;

export const SAMPLE_HISTORY_DAYS = 45;

/** Published credentials of the sample company; see README for usage. */
export const DEMO_PASSWORD = "Aurora@2026!";
export const DEMO_CHANNEL_API_KEY = "demo-amz-key-0000000000000000";

/** One user per role. The account name is the local part of the email address. */
export const DEMO_USERS: { role: Role; name: string; account: string }[] = [
  { role: "admin", name: "Asha Admin", account: "admin" },
  { role: "ops_manager", name: "Omkar Ops", account: "ops" },
  { role: "warehouse", name: "Wasim Warehouse", account: "warehouse" },
  { role: "sales", name: "Sneha Sales", account: "sales" },
  { role: "purchasing", name: "Pranav Purchasing", account: "purchasing" },
  { role: "finance", name: "Farah Finance", account: "finance" },
  { role: "viewer", name: "Vikram Viewer", account: "viewer" },
];

export const demoEmail = (account: string, slug: string) => `${account}@${slug}.test`;
