"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { SALES_FLOW } from "@/lib/flows";
import { formatQty } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { suggestReorderQty } from "@/modules/purchasing/state";

const ORDER = { qty: 96, price: 41_00, cost: 29_00, onHand: 864, reorderPoint: 800, perCase: 24 };

const MOVES = [
  { action: "Confirm the order", who: "Sales" },
  { action: "Pack it", who: "Warehouse" },
  { action: "Ship it", who: "Warehouse" },
  { action: "Mark it delivered", who: "Warehouse" },
];

/** What each team sees after `step` moves, using the same rules as the application. */
function viewAt(step: number) {
  const reserved = step === 1 || step === 2 ? ORDER.qty : 0;
  const onHand = step >= 3 ? ORDER.onHand - ORDER.qty : ORDER.onHand;
  const available = onHand - reserved;
  const suggestion =
    available < ORDER.reorderPoint
      ? `Low: buy ${formatQty(suggestReorderQty(available, ORDER.reorderPoint, ORDER.perCase))}`
      : "Above the reorder point";
  return [
    {
      team: "Sales",
      label: "Can still be sold",
      value: formatQty(available),
      note: `${formatQty(reserved)} promised to customers`,
    },
    {
      team: "Warehouse",
      label: "Next job",
      value: ["None", "Pick and pack", "Load the truck", "Track delivery", "None"][step],
      note: `${formatQty(onHand)} on the shelf`,
    },
    { team: "Purchasing", label: "Stock level", value: formatQty(available), note: suggestion },
    {
      team: "Finance",
      label: "Stock value",
      value: formatINR(onHand * ORDER.cost),
      note: step >= 3 ? `${formatINR(ORDER.qty * ORDER.price)} sold` : "Nothing sold yet",
    },
  ];
}

/** Walk one order through its lifecycle and see which figures change for each team. */
export function OrderDemo() {
  const [step, setStep] = useState(0);
  const views = viewAt(step);
  const before = step > 0 ? viewAt(step - 1) : views;
  const move = MOVES[step];

  return (
    <section
      aria-label="Follow one order"
      className="border-line bg-surface overflow-hidden rounded-lg border shadow-[0_16px_40px_rgb(24_25_27/0.14)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="code text-lg font-semibold">SO-2026-000214</p>
          <p className="text-muted">{ORDER.qty} × Crunchy Masala Chips 150g, for a distributor in Mumbai</p>
        </div>
        {move ? (
          <Button onClick={() => setStep(step + 1)}>
            {move.who}: {move.action.toLowerCase()}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => setStep(0)}>
            <RotateCcw size={16} strokeWidth={1.75} />
            Start again
          </Button>
        )}
      </div>
      <ol className="border-line grid grid-cols-5 border-y text-xs sm:text-[13px]">
        {SALES_FLOW.stages.map((s, i) => (
          <li
            key={s.status}
            aria-current={i === step ? "step" : undefined}
            className={cn(
              "border-line flex items-center justify-center gap-1 border-r px-0.5 py-2.5 last:border-r-0",
              i === step ? "bg-mark text-mark-ink font-semibold" : i < step ? "text-ink" : "text-faint",
            )}
          >
            {i < step && <Check size={14} strokeWidth={2} className="hidden sm:block" />}
            <span className="truncate">{s.label}</span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2" aria-live="polite">
        {views.map((v, i) => {
          const changed = v.value !== before[i].value || v.note !== before[i].note;
          return (
            <div
              key={v.team}
              className="border-line border-b p-4 odd:border-r sm:p-5 [&:nth-last-child(-n+2)]:border-b-0"
            >
              <p className="flex items-center justify-between gap-2">
                <span className="font-semibold">{v.team}</span>
                {changed && <span className="bg-sunken rounded px-1.5 py-0.5 text-xs">Updated</span>}
              </p>
              <p className="text-muted mt-3 text-[13px]">{v.label}</p>
              <p className="text-xl leading-7 font-semibold tabular-nums sm:text-2xl sm:leading-8">
                {v.value}
              </p>
              <p className="text-muted text-[13px]">{v.note}</p>
            </div>
          );
        })}
      </div>
      <p className="border-line bg-canvas min-h-16 border-t px-5 py-3 leading-5">
        {step === 0
          ? "Press the button to move the order. Nobody sends a message, yet all four teams see the change."
          : SALES_FLOW.stages[step].now}
      </p>
    </section>
  );
}
