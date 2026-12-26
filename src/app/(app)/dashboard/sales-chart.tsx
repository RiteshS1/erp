"use client";

import { useState } from "react";
import { cn } from "@/components/ui/cn";
import { formatDate, formatRupees, plural } from "@/lib/format";

type Day = { day: string; revenue: number; orders: number };

/** Round the axis up to a multiple of a power of ten that halves cleanly, so gridlines carry readable numbers. */
function niceMax(v: number) {
  const pow = 10 ** Math.floor(Math.log10(Math.max(1, v)));
  return ([1, 2, 4, 6, 8, 10].find((m) => v <= m * pow) ?? 10) * pow;
}

/** Sales per day. One series, so one neutral colour; today is the yellow one. */
export function SalesChart({ days }: { days: Day[] }) {
  const last = days.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.revenue)));
  // Nothing picked: the headline is the whole period. Pointing at a day swaps it for that day.
  const day = picked === null ? null : days[picked];
  const revenue = day?.revenue ?? days.reduce((sum, d) => sum + d.revenue, 0);
  const orders = day?.orders ?? days.reduce((sum, d) => sum + d.orders, 0);

  return (
    <div className="px-4 pt-4 pb-4">
      <p className="mb-5" aria-live="polite">
        <span className="text-xl font-semibold">{formatRupees(revenue)}</span>
        <span className="text-muted ml-2">
          {day ? `on ${formatDate(day.day)}` : `in ${days.length} days`}, from {plural(orders, "order")}
        </span>
      </p>
      <div className="grid grid-cols-[4.5rem_1fr]">
        <div className="text-faint relative h-56 text-xs tabular-nums">
          {[1, 0.5, 0].map((t) => (
            <span key={t} className="absolute right-3 -translate-y-1/2" style={{ top: `${(1 - t) * 100}%` }}>
              {formatRupees(max * t)}
            </span>
          ))}
        </div>
        <div
          role="group"
          tabIndex={0}
          aria-label="Sales per day, last 30 days. Use the left and right arrow keys to read each day."
          onPointerLeave={() => setPicked(null)}
          onBlur={() => setPicked(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
            if (!step) return;
            e.preventDefault();
            setPicked(Math.min(last, Math.max(0, (picked ?? last) + step)));
          }}
          className="relative flex h-56"
        >
          {[0, 50, 100].map((t) => (
            <div key={t} className="border-line absolute inset-x-0 border-t" style={{ top: `${t}%` }} />
          ))}
          {days.map((d, i) => (
            // The whole column is the hover target, not just the bar.
            <div
              key={d.day}
              onPointerEnter={() => setPicked(i)}
              className="relative flex flex-1 items-end justify-center px-px"
            >
              <div
                className={cn(
                  "w-full max-w-5 rounded-t transition-colors duration-100",
                  i === last ? "bg-mark" : picked === i ? "bg-ink" : "bg-faint",
                )}
                style={{ height: `${(d.revenue / max) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <div />
        <div className="text-faint mt-2 flex justify-between text-xs">
          <span>{formatDate(days[0].day)}</span>
          <span className="text-ink font-medium">Today</span>
        </div>
      </div>
      <details className="mt-4">
        <summary className="text-muted hover:text-ink cursor-pointer text-[13px]">See the numbers</summary>
        <table className="mt-3 w-full text-[13px]">
          <thead>
            <tr className="text-muted text-left">
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">Orders</th>
              <th className="py-1 text-right font-medium">Sales</th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map((d) => (
              <tr key={d.day} className="border-line border-t">
                <td className="py-1">{formatDate(d.day)}</td>
                <td className="py-1 text-right tabular-nums">{d.orders}</td>
                <td className="py-1 text-right tabular-nums">{formatRupees(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
