import { Check } from "lucide-react";
import type { Flow } from "@/lib/flows";
import { cn } from "./cn";

/**
 * Where a document is, what that means, and what happens next.
 * This is the signature of the interface: the yellow block is always "you are here".
 */
export function StageTrack({ flow, status }: { flow: Flow; status: string }) {
  const current = flow.stages.findIndex((s) => s.status === status);
  if (current === -1) {
    return (
      <p className="border-line bg-surface text-muted mb-6 rounded-lg border px-5 py-4">{flow.cancelled}</p>
    );
  }
  const stage = flow.stages[current];
  const finished = !stage.next;

  return (
    <section className="border-line bg-surface mb-6 overflow-hidden rounded-lg border">
      <ol className="flex flex-col sm:flex-row">
        {flow.stages.map((s, i) => {
          const done = i < current || (finished && i === current);
          return (
            <li
              key={s.status}
              aria-current={i === current ? "step" : undefined}
              className={cn(
                "border-line flex flex-1 items-center gap-2 border-b px-4 py-2.5 sm:border-r sm:last:border-r-0",
                i === current ? "bg-mark text-ink font-semibold" : done ? "text-ink" : "text-faint",
              )}
            >
              {done && <Check size={16} strokeWidth={2} />}
              {s.label}
            </li>
          );
        })}
      </ol>
      <div className="grid gap-x-8 gap-y-1 px-4 py-3.5 leading-5 sm:grid-cols-2">
        <p>{stage.now}</p>
        {stage.next && (
          <p className="text-muted">
            <span className="text-ink font-medium">Next:</span> {stage.next}
          </p>
        )}
      </div>
    </section>
  );
}
