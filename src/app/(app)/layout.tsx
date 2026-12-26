import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppMobileNav, AppQuickFind, AppSidebarNav } from "@/components/shell/app-sidebar";
import { BrandStyle, CompanyBrand } from "@/components/shell/company-brand";
import { UserMenu } from "@/components/shell/user-menu";
import { PRODUCT } from "@/lib/brand";
import { getCurrentCompany } from "@/server/session";

/** Browser tabs carry the company's name rather than the product's. */
export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getCurrentCompany();
  return { title: { default: name, template: `%s | ${name}` } };
}

/**
 * Application shell. The frame is prerendered; sections that depend on the signed-in user
 * stream in behind Suspense.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <Suspense>
        <BrandStyle />
      </Suspense>
      <a
        href="#content"
        className="bg-ink sr-only z-50 rounded-md px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside className="border-line bg-surface sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto border-r md:flex">
        <Link href="/dashboard" className="mb-4 flex h-14 shrink-0 items-center px-5">
          <Suspense>
            <CompanyBrand />
          </Suspense>
        </Link>
        <Suspense>
          <AppSidebarNav />
        </Suspense>
        <p className="text-faint mt-auto px-5 py-4 text-xs">
          Runs on{" "}
          <Link href="/" className="hover:text-ink underline underline-offset-2">
            {PRODUCT}
          </Link>
        </p>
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
