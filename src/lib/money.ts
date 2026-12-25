/**
 * Money helpers. All amounts are integers in minor units (paise).
 * ₹1,234.50 is stored as 123450.
 */

/** Round half away from zero — the convention used on Indian tax invoices. */
export function roundHalfAwayFromZero(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value));
}

/** Apply a rate in basis points (1800 = 18%) to an amount in minor units. */
export function applyBps(amountMinor: number, bps: number): number {
  return roundHalfAwayFromZero((amountMinor * bps) / 10_000);
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

/** 123450 -> "₹1,234.50" (Indian digit grouping: ₹12,34,567.00). */
export function formatINR(amountMinor: number): string {
  return inr.format(amountMinor / 100);
}

/** "1234.5" -> 123450. Parses user input safely without float drift. */
export function parseRupeesToMinor(input: string): number {
  const trimmed = input.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) throw new Error(`Invalid amount: "${input}"`);
  const [whole, frac = ""] = trimmed.replace("-", "").split(".");
  const minor = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return trimmed.startsWith("-") ? -minor : minor;
}
