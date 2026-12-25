import { describe, expect, it } from "vitest";
import { allocateFefo, type AvailableBatch } from "./fefo";

const today = "2026-12-01";
const b = (id: string, expiryDate: string | null, available: number): AvailableBatch => ({
  stockLevelId: id,
  batchId: id,
  expiryDate,
  available,
});

describe("FEFO allocation", () => {
  it("takes the soonest-expiring batch first", () => {
    const r = allocateFefo([b("late", "2027-06-01", 100), b("early", "2027-01-15", 100)], 30, { today });
    expect(r).toEqual({ ok: true, allocations: [{ stockLevelId: "early", batchId: "early", qty: 30 }] });
  });

  it("spills over into the next batch", () => {
    const r = allocateFefo([b("a", "2027-01-01", 10), b("b", "2027-02-01", 50)], 25, { today });
    expect(r.ok && r.allocations.map((x) => [x.batchId, x.qty])).toEqual([
      ["a", 10],
      ["b", 15],
    ]);
  });

  it("skips expired and near-expiry batches", () => {
    const r = allocateFefo(
      [b("expired", "2026-11-30", 100), b("near", "2026-12-20", 100), b("ok", "2027-03-01", 100)],
      10,
      { today, minDaysToExpiry: 30 },
    );
    expect(r.ok && r.allocations[0].batchId).toBe("ok");
  });

  it("uses non-expiring stock last", () => {
    const r = allocateFefo([b("forever", null, 100), b("dated", "2027-01-01", 5)], 8, { today });
    expect(r.ok && r.allocations.map((x) => x.batchId)).toEqual(["dated", "forever"]);
  });

  it("reports the shortage when there is not enough", () => {
    const r = allocateFefo([b("a", "2027-01-01", 3), b("b", "2027-01-02", 0)], 10, { today });
    expect(r).toMatchObject({ ok: false, shortBy: 7 });
  });

  it("rejects non-positive quantities", () => {
    expect(() => allocateFefo([], 0, { today })).toThrow();
  });
});
