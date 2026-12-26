import { can } from "@/lib/rbac";
import { getCurrentUser } from "@/server/session";
import { MobileNav } from "./mobile-nav";
import { NAV } from "./nav-config";
import { QuickFind } from "./quick-find";
import { SidebarNav } from "./sidebar-nav";

/** Navigation entries the current role may open. */
async function allowedNav() {
  const user = await getCurrentUser();
  return NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user?.role, i.permission)) })).filter(
    (g) => g.items.length > 0,
  );
}

export async function AppSidebarNav() {
  return <SidebarNav groups={await allowedNav()} />;
}

export async function AppMobileNav() {
  return <MobileNav groups={await allowedNav()} />;
}

export async function AppQuickFind() {
  return <QuickFind groups={await allowedNav()} />;
}
