"use client";

import {
  ArrowLeftRight,
  BookOpen,
  Boxes,
  ClipboardList,
  Handshake,
  LayoutList,
  Package,
  ReceiptText,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import type { NavGroup, NavIcon } from "./nav-config";

export const ICONS: Record<NavIcon, LucideIcon> = {
  today: LayoutList,
  help: BookOpen,
  salesOrder: ReceiptText,
  stock: Boxes,
  transfer: ArrowLeftRight,
  ledger: ScrollText,
  purchaseOrder: ClipboardList,
  product: Package,
  warehouse: Warehouse,
  partner: Handshake,
  channel: Store,
  audit: ShieldCheck,
  settings: SlidersHorizontal,
};

export function SidebarNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5 px-3 pb-6" aria-label="Main">
      {groups.map((g) => (
        <div key={g.label}>
          <div className="text-faint mb-1 px-2.5 text-xs">{g.label}</div>
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = ICONS[item.icon];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center gap-2.5 rounded-md px-2.5 transition-colors duration-150",
                      active
                        ? "bg-mark text-mark-ink font-semibold"
                        : "text-muted hover:bg-sunken hover:text-ink",
                    )}
                  >
                    <Icon size={16} strokeWidth={1.75} className="shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
