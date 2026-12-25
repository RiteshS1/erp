/**
 * FEFO — First Expiry, First Out.
 *
 * For perishable FMCG goods we always ship the batch that expires soonest, so
 * stock doesn't rot on the shelf. (FIFO, by arrival date, is the non-perishable
 * equivalent.) We also refuse batches too close to expiry: a supermarket won't
 * accept biscuits that expire next week.
 *
 * Pure function => exhaustively unit tested without a database.
 */
export type AvailableBatch = {
  stockLevelId: string;
  batchId: string | null;
  expiryDate: string | null; // ISO date; null = does not expire
  available: number; // onHand - reserved
};

export type Allocation = { stockLevelId: string; batchId: string | null; qty: number };

export type AllocationResult =
  { ok: true; allocations: Allocation[] } | { ok: false; shortBy: number; allocations: Allocation[] };

export function allocateFefo(
  batches: AvailableBatch[],
  qty: number,
  opts: { today: string; minDaysToExpiry?: number } = { today: new Date().toISOString().slice(0, 10) },
): AllocationResult {
  if (!Number.isInteger(qty) || qty <= 0) throw new Error("qty must be a positive integer");
  const minDays = opts.minDaysToExpiry ?? 0;
  const cutoff = addDays(opts.today, minDays);

  const eligible = batches
    .filter((b) => b.available > 0)
    .filter((b) => b.expiryDate === null || b.expiryDate > cutoff)
    .sort((a, b) => {
      // soonest expiry first; non-expiring stock last
      if (a.expiryDate === b.expiryDate) return 0;
      if (a.expiryDate === null) return 1;
      if (b.expiryDate === null) return -1;
      return a.expiryDate < b.expiryDate ? -1 : 1;
    });

  const allocations: Allocation[] = [];
  let remaining = qty;
  for (const b of eligible) {
    if (remaining === 0) break;
    const take = Math.min(b.available, remaining);
    allocations.push({ stockLevelId: b.stockLevelId, batchId: b.batchId, qty: take });
    remaining -= take;
  }

  return remaining === 0 ? { ok: true, allocations } : { ok: false, shortBy: remaining, allocations };
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
