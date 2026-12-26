/**
 * Display formatting. The time zone is pinned to India on purpose: servers
 * usually run in UTC, so without it a 1 a.m. dispatch would show yesterday's date.
 */
const TZ = "Asia/Kolkata";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
});
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TZ,
});
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** "2027-04-12" -> "12 Apr 2027". Date-only strings are read as noon UTC so no time zone can shift the day. */
export function formatDate(value: string | Date | null | undefined, fallback = "Not set"): string {
  if (!value) return fallback;
  return dateFmt.format(typeof value === "string" ? new Date(`${value.slice(0, 10)}T12:00:00Z`) : value);
}

/** "25 Dec, 12:15 pm" */
export function formatDateTime(value: Date | string | null | undefined, fallback = "Not yet"): string {
  return value ? dateTimeFmt.format(new Date(value)) : fallback;
}

/** 98123 -> "98,123" with Indian grouping. */
export const formatQty = (n: number) => n.toLocaleString("en-IN");

/** Rupees without paise, for summaries. Documents always show paise (see formatINR). */
export const formatRupees = (minor: number) => rupees.format(minor / 100);

export const plural = (n: number, one: string, many = `${one}s`) => `${formatQty(n)} ${n === 1 ? one : many}`;

/** "partially_received" -> "partially received" */
export const humanize = (s: string) => s.replaceAll("_", " ");
