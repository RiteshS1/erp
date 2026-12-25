import Link from "next/link";
import { Suspense } from "react";
import { AppSidebarNav, SidebarNavSkeleton } from "@/components/shell/app-sidebar";
import { UserMenu } from "@/components/shell/user-menu";

/**
 * App shell. The frame (sidebar background, header) is static and prerendered;
 * the user-specific parts stream in behind <Suspense> (Next.js Partial Prerendering).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <aside className="bg-sidebar sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto md:block">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-5 pt-5">
          <div className="bg-brand grid size-7 place-items-center rounded-md text-xs font-bold text-white">
            A
          </div>
          <span className="text-sm font-semibold text-white">Aurora ERP</span>
        </Link>
        <Suspense fallback={<SidebarNavSkeleton />}>
          <AppSidebarNav />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line bg-surface/90 sticky top-0 z-10 flex h-14 items-center justify-between border-b px-6 backdrop-blur">
          <div className="text-muted text-xs">Aurora Consumer Goods Pvt Ltd · FY 2026-27</div>
          <Suspense fallback={<div className="bg-sunken h-8 w-40 animate-pulse rounded" />}>
            <UserMenu />
          </Suspense>
        </header>
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
