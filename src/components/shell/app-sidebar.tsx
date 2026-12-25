import { can } from "@/lib/rbac";
import { getCurrentUser } from "@/server/session";
import { NAV } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

export async function AppSidebarNav() {
  const user = await getCurrentUser();
  const groups = NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => can(user?.role, i.permission)),
  })).filter((g) => g.items.length > 0);
  return <SidebarNav groups={groups} />;
}

export function SidebarNavSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-5 py-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="bg-sidebar-active h-5 animate-pulse rounded" />
      ))}
    </div>
  );
}
