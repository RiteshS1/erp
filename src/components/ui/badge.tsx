import type { ReactNode } from "react";
import { humanize } from "@/lib/format";
import { cn } from "./cn";

export type Tone = "neutral" | "ok" | "warn" | "bad" | "info";

const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-muted",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * One place decides the colour of every status, and colour carries one meaning each:
 * grey = not started or dropped, blue = moving, orange = someone must act, green = done.
 */
const STATUS_TONE: Record<string, Tone> = {
  draft: "neutral",
  pending_approval: "warn",
  approved: "info",
  confirmed: "info",
  packed: "info",
  in_transit: "info",
  partially_received: "warn",
  shipped: "info",
  delivered: "ok",
  received: "ok",
  cancelled: "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{humanize(status)}</Badge>;
}
