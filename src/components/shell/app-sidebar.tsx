import { can } from "@/lib/rbac";
import { getCurrentProfile, getCurrentUser } from "@/server/session";
import { CompanyBrand } from "./company-brand";
import { MobileNav } from "./mobile-nav";
import { NAV } from "./nav-config";
import { QuickFind } from "./quick-find";
import { SidebarNav } from "./sidebar-nav";

/** Navigation entries the current role may open, in the vocabulary of the company's industry. */
async function allowedNav() {
  const [user, { terms }] = await Promise.all([getCurrentUser(), getCurrentProfile()]);
  return NAV.map((g) => ({
    ...g,
    items: g.items
      .filter((i) => can(user?.role, i.permission))
      .map((i) => (i.href === "/master/products" ? { ...i, label: terms.products } : i)),
  })).filter((g) => g.items.length > 0);
}

export async function AppSidebarNav() {
  return <SidebarNav groups={await allowedNav()} />;
}

export async function AppMobileNav() {
  return <MobileNav groups={await allowedNav()} brand={<CompanyBrand />} />;
}

export async function AppQuickFind() {
  return <QuickFind groups={await allowedNav()} />;
}
