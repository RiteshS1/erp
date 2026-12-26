import Link from "next/link";
import { Suspense } from "react";
import { AppMobileNav, AppQuickFind, AppSidebarNav } from "@/components/shell/app-sidebar";
import { Logo } from "@/components/shell/logo";
import { UserMenu } from "@/components/shell/user-menu";
import { COMPANY } from "@/lib/brand";

/**
 * App shell. The frame (sidebar, header) is static and prerendered; the parts that
 * depend on who is signed in stream in behind <Suspense> (Partial Prerendering).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <a
        href="#content"
        className="bg-ink sr-only z-50 rounded-md px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside className="border-line bg-surface sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto border-r md:block">
        <Link href="/dashboard" className="flex h-14 items-center px-5">
          <Logo />
        </Link>
        <p className="text-muted px-5 pt-1 pb-5 text-[13px]">{COMPANY}</p>
        <Suspense>
          <AppSidebarNav />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line bg-surface sticky top-0 z-10 flex h-14 items-center gap-3 border-b px-4 md:px-8">
          <div className="md:hidden">
            <Suspense>
              <AppMobileNav />
            </Suspense>
          </div>
          <div className="flex min-w-0 flex-1">
            <Suspense>
              <AppQuickFind />
            </Suspense>
          </div>
          <Suspense>
            <UserMenu />
          </Suspense>
        </header>
        <main id="content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
