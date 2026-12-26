import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { formatQty } from "@/lib/format";
import { can, type Permission, type Role } from "@/lib/rbac";
import type { getWorkQueue } from "@/modules/dashboard/queries";

type Queue = Awaited<ReturnType<typeof getWorkQueue>>;

/** `act` is the permission needed to do the work; `see` to open the list. */
const JOBS: {
  key: keyof Queue;
  one: string;
  many: string;
  owner: string;
  act: Permission;
  see: Permission;
  href: string;
}[] = [
  {
    key: "toApprove",
    one: "purchase order needs approval",
    many: "purchase orders need approval",
    owner: "finance or operations",
    act: "purchasing:approve",
    see: "purchasing:view",
    href: "/purchasing/orders?status=pending_approval",
  },
  {
    key: "toConfirm",
    one: "draft order to confirm",
    many: "draft orders to confirm",
    owner: "sales",
    act: "sales:create",
    see: "sales:view",
    href: "/sales/orders?status=draft",
  },
  {
    key: "toPack",
    one: "order to pack",
    many: "orders to pack",
    owner: "the warehouse",
    act: "sales:fulfil",
    see: "sales:view",
    href: "/sales/orders?status=confirmed",
  },
  {
    key: "toShip",
    one: "packed order to ship",
    many: "packed orders to ship",
    owner: "the warehouse",
    act: "sales:fulfil",
    see: "sales:view",
    href: "/sales/orders?status=packed",
  },
  {
    key: "toReceive",
    one: "supplier delivery to receive",
    many: "supplier deliveries to receive",
    owner: "the warehouse",
    act: "purchasing:receive",
    see: "purchasing:view",
    href: "/purchasing/orders?status=approved",
  },
  {
    key: "partReceived",
    one: "purchase order still missing goods",
    many: "purchase orders still missing goods",
    owner: "the warehouse",
    act: "purchasing:receive",
    see: "purchasing:view",
    href: "/purchasing/orders?status=partially_received",
  },
  {
    key: "inTransit",
    one: "transfer on the road",
    many: "transfers on the road",
    owner: "the warehouse",
    act: "inventory:transfer",
    see: "inventory:view",
    href: "/inventory/transfers",
  },
  {
    key: "lowStock",
    one: "item running low in a warehouse",
    many: "items running low in a warehouse",
    owner: "purchasing",
    act: "purchasing:create",
    see: "inventory:view",
    href: "/inventory/stock?filter=low",
  },
  {
    key: "expiring",
    one: "unit expires within 30 days",
    many: "units expire within 30 days",
    owner: "the warehouse",
    act: "inventory:adjust",
    see: "inventory:view",
    href: "/inventory/stock",
  },
];

/** Documents waiting for action, with the current user's own work first. */
export function WorkQueue({ queue, role }: { queue: Queue; role: Role }) {
  const jobs = JOBS.filter((j) => queue[j.key] > 0 && can(role, j.see)).sort(
    (a, b) => Number(can(role, b.act)) - Number(can(role, a.act)),
  );
  return (
    <Card>
      <CardHeader title="Needs doing" />
      {jobs.length === 0 ? (
        <p className="text-muted px-4 py-8">
          Nothing is waiting. Every order, delivery and approval is done.
        </p>
      ) : (
        <ul>
          {jobs.map((j) => (
            <li key={j.key} className="border-line border-b last:border-b-0">
              <Link href={j.href} className="hover:bg-canvas flex items-center gap-4 px-4 py-2.5">
                <span className="w-10 text-right text-lg font-semibold tabular-nums">
                  {formatQty(queue[j.key])}
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-between gap-x-4 sm:flex-row">
                  <span>{queue[j.key] === 1 ? j.one : j.many}</span>
                  {!can(role, j.act) && <span className="text-muted text-[13px]">Waiting for {j.owner}</span>}
                </span>
                <ChevronRight size={16} strokeWidth={1.75} className="text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
