"use client";

import { RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { RoleArt } from "@/components/art/role-art";
import { Carton, Lorry, outline, Van } from "@/components/art/scene";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { formatQty, formatRupees } from "@/lib/format";
import { suggestReorderQty } from "@/modules/purchasing/state";

/** One carton in the drawing stands for 96 bottles. */
const PER_CARTON = 96;
const START = 9 * PER_CARTON;
const REORDER_POINT = 800;
const COST = 128_00;
const PRICE = 152_00;
const REMAINING = START - PER_CARTON;
const ORDERED = suggestReorderQty(REMAINING, REORDER_POINT, PER_CARTON);

type Room = "sales" | "purchasing" | "finance" | "warehouse";

/** Each step: who acted, what it means, and the action that leads to the next step. */
const STEPS: { room: Room; text: string; next?: string }[] = [
  {
    room: "sales",
    text: "A shop in Mumbai asks for 96 bottles of sunflower oil. That is one carton.",
    next: "Sales: confirm the order",
  },
  {
    room: "sales",
    text: "The carton is now reserved. It is still on the shelf, but nobody else can sell it.",
    next: "Warehouse: pack it",
  },
  {
    room: "warehouse",
    text: "The warehouse has packed the carton that was tagged. No one had to phone downstairs.",
    next: "Warehouse: ship it",
  },
  {
    room: "warehouse",
    text: "The van has left. Stock went down and finance saw the sale at the same moment.",
    next: "Purchasing: order more",
  },
  {
    room: "purchasing",
    text: `Fewer than ${REORDER_POINT} are left, so purchasing ordered ${ORDERED}. The system suggested the number.`,
    next: "Finance: approve the purchase",
  },
  {
    room: "finance",
    text: "The purchase was above the company's limit, so a second person had to agree. The lorry is here.",
    next: "Warehouse: count it in",
  },
  {
    room: "warehouse",
    text: "The delivery is counted, and sales can sell it straight away. Every room read the same record.",
  },
];

function figures(step: number): Record<Room, { value: string; note: string }> {
  const onHand = step < 3 ? START : step < 6 ? REMAINING : REMAINING + ORDERED;
  const reserved = step === 1 || step === 2 ? PER_CARTON : 0;
  return {
    purchasing: {
      value: step < 3 ? "Stock is fine" : step < 6 ? "Running low" : "Topped up",
      note: [
        "Nothing to buy",
        "Nothing to buy",
        "Nothing to buy",
        `Suggests ${ORDERED} more`,
        "Waiting for approval",
        `${ORDERED} at the gate`,
        `${ORDERED} received`,
      ][step],
    },
    sales: { value: `${formatQty(onHand - reserved)} to sell`, note: `${reserved || "None"} reserved` },
    finance: {
      value: formatRupees(onHand * COST),
      note:
        step === 4
          ? `Asked to approve ${formatRupees(ORDERED * COST)}`
          : step >= 3
            ? `${formatRupees(PER_CARTON * PRICE)} sold today`
            : "Worth of stock",
    },
    warehouse: {
      value: `${formatQty(onHand)} on the shelf`,
      note: [
        "Nothing to do",
        "1 carton to pack",
        "1 carton to ship",
        "All shipped",
        "All shipped",
        "1 lorry to unload",
        "All counted",
      ][step],
    },
  };
}

/** Rack position of a carton: six per shelf, filled from the floor up. */
const slot = (i: number) => ({
  x: 18 + (i % 2) * 54 + Math.floor((i % 6) / 2) * 116,
  y: 155 - Math.floor(i / 6) * 66,
});

/**
 * Cutaway of a warehouse in which every room is a department. Moving an order forward
 * moves cartons through the building and updates the figures of every room, using the
 * same stock and reorder rules as the application.
 */
export function WarehouseScene() {
  const [step, setStep] = useState(0);
  const now = figures(step);
  const before = figures(Math.max(0, step - 1));
  const { room, text, next } = STEPS[step];
  const changed = (r: Room) => now[r].value !== before[r].value || now[r].note !== before[r].note;

  return (
    <section aria-label="Follow one order through the building">
      <div aria-hidden="true" className="relative mx-auto h-9 w-[97%]">
        <div className="bg-ink absolute inset-0 [clip-path:polygon(5%_0,95%_0,100%_100%,0_100%)]" />
        <div className="absolute inset-x-[6%] inset-y-2 bg-[repeating-linear-gradient(to_right,var(--color-muted)_0_2px,transparent_2px_16px)]" />
      </div>
      <div className="border-ink bg-ink grid gap-[3px] border-[3px] sm:grid-cols-3">
        <Office
          room="purchasing"
          name="Purchasing"
          lit={room === "purchasing"}
          updated={changed("purchasing")}
          {...now.purchasing}
        />
        <Office room="sales" name="Sales" lit={room === "sales"} updated={changed("sales")} {...now.sales} />
        <Office
          room="finance"
          name="Finance"
          lit={room === "finance"}
          updated={changed("finance")}
          {...now.finance}
        />
        <div className="grid gap-[3px] sm:col-span-3 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
          <Wall lit={room === "warehouse"}>
            <Label
              name="Warehouse"
              lit={room === "warehouse"}
              updated={changed("warehouse")}
              {...now.warehouse}
            />
          </Wall>
          <Floor step={step} />
        </div>
      </div>
      <div className="border-ink bg-surface flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-[3px] border-t-0 px-4 py-3 sm:px-5">
        <p className="min-h-12 max-w-[62ch] flex-1 basis-64 text-base leading-6" aria-live="polite">
          {text}
        </p>
        {next ? (
          <Button onClick={() => setStep(step + 1)} className="h-11 px-5 text-base">
            {next}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => setStep(0)} className="h-11 px-5 text-base">
            <RotateCcw size={16} strokeWidth={1.75} />
            Start again
          </Button>
        )}
      </div>
    </section>
  );
}

function Wall({ lit, className, children }: { lit: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "px-4 py-3 transition-colors duration-300 sm:px-5 sm:py-4",
        lit ? "bg-mark text-mark-ink" : "bg-surface",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Label({
  name,
  value,
  note,
  lit,
  updated,
}: {
  name: string;
  value: string;
  note: string;
  lit: boolean;
  updated: boolean;
}) {
  return (
    <div>
      <h3 className="flex items-center gap-2 font-semibold">
        {name}
        {updated && !lit && (
          <span className="bg-sunken rounded px-1.5 py-0.5 text-xs font-normal">Updated</span>
        )}
      </h3>
      <p className="mt-1 text-xl leading-7 font-semibold tabular-nums">{value}</p>
      <p className={cn("leading-5", !lit && "text-muted")}>{note}</p>
    </div>
  );
}

function Office({ room, ...label }: { room: Exclude<Room, "warehouse"> } & Parameters<typeof Label>[0]) {
  return (
    <Wall lit={label.lit} className="flex items-end justify-between gap-3 pb-0 sm:pb-0">
      <div className="self-start pb-3">
        <Label {...label} />
      </div>
      <RoleArt role={room} className="w-24 shrink-0 sm:hidden lg:block lg:w-32" />
    </Wall>
  );
}

/** Rack, packing bench and loading dock. */
function Floor({ step }: { step: number }) {
  const order = step < 2 ? slot(8) : step === 2 ? { x: 405, y: 105 } : { x: 1010, y: 139 };
  return (
    <svg viewBox="0 0 780 208" className="bg-canvas block w-full" aria-hidden="true" fill="none">
      <rect x="540" width="240" height="208" className="fill-sunken" />
      <g {...outline} className="stroke-ink">
        {[10, 126, 242, 358].map((x) => (
          <path key={x} d={`M${x} 10v192`} strokeWidth="5" />
        ))}
        <path d="M10 72h348M10 138h348" strokeWidth="5" />
        <path d="M390 154h94M400 154v48M474 154v48" strokeWidth="5" />
        <path d="M540 0v38" strokeWidth="6" />
      </g>
      <Move x={step >= 3 ? 820 : 552} y={0} hidden={step > 4}>
        <Van />
      </Move>
      <Move x={step === 5 ? 548 : 820} y={0} hidden={step < 5}>
        <Lorry />
      </Move>
      {Array.from({ length: 8 }, (_, i) => (
        <Carton key={i} {...slot(i)} />
      ))}
      <Move {...order} hidden={step > 3}>
        <Carton tagged={step > 0} />
      </Move>
      {Array.from({ length: ORDERED / PER_CARTON }, (_, i) => {
        const inLorry = { x: 556 + (i % 3) * 49, y: 136 - Math.floor(i / 3) * 47 };
        const at = step < 5 ? { x: inLorry.x + 272, y: inLorry.y } : step === 5 ? inLorry : slot(8 + i);
        return (
          <Move key={i} {...at} hidden={step < 5} delay={step === 6 ? i * 50 : 0}>
            <Carton />
          </Move>
        );
      })}
      <path d="M0 205h780" className="stroke-ink" strokeWidth="6" />
    </svg>
  );
}

function Move({
  x,
  y,
  hidden,
  delay = 0,
  children,
}: {
  x: number;
  y: number;
  hidden?: boolean;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <g
      className={cn(
        "ease-out-quick transition-transform duration-700",
        hidden && "invisible transition-none",
      )}
      style={{ transform: `translate(${x}px, ${y}px)`, transitionDelay: `${delay}ms` }}
    >
      {children}
    </g>
  );
}
