import { formatDateTime, humanize } from "@/lib/format";
import { Card, CardHeader } from "./card";

/** Audit actions are stored as "sales_order.ship"; people read "Shipped". */
const VERB: Record<string, string> = {
  create: "Created",
  confirm: "Confirmed",
  pack: "Packed",
  ship: "Shipped",
  deliver: "Delivered",
  cancel: "Cancelled",
  submit: "Submitted",
  approve: "Approved",
  reject: "Rejected",
  receive: "Received",
};

export function HistoryCard({ entries }: { entries: { action: string; at: Date; actor: string | null }[] }) {
  return (
    <Card>
      <CardHeader title="History" />
      <ol className="flex flex-col gap-3 p-4">
        {entries.map((h, i) => {
          const key = h.action.split(".")[1] ?? h.action;
          return (
            <li key={i} className="flex flex-wrap justify-between gap-x-3">
              <span>
                {VERB[key] ?? humanize(key)} by {h.actor ?? "the system"}
              </span>
              <time className="text-faint text-[13px]" dateTime={h.at.toISOString()}>
                {formatDateTime(h.at)}
              </time>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
