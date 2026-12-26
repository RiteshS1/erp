import { describe, expect, it } from "vitest";
import { applyBps, formatINR, parseRupeesToMinor, roundHalfAwayFromZero } from "./money";

describe("money", () => {
  it("rounds half away from zero", () => {
    expect(roundHalfAwayFromZero(2.5)).toBe(3);
    expect(roundHalfAwayFromZero(-2.5)).toBe(-3);
    expect(roundHalfAwayFromZero(2.4)).toBe(2);
  });

  it("applies basis points without float drift", () => {
    expect(applyBps(10_000, 1800)).toBe(1800); /* 18% of ₹100 */
    expect(applyBps(333, 1800)).toBe(60); /* 59.94 -> 60 */
  });

  it("formats with Indian digit grouping", () => {
    expect(formatINR(123456789)).toBe("₹12,34,567.89");
  });

  it("parses rupee strings into paise exactly", () => {
    expect(parseRupeesToMinor("1234.5")).toBe(123450);
    expect(parseRupeesToMinor("0.1")).toBe(10);
    expect(parseRupeesToMinor("-3.05")).toBe(-305);
    expect(() => parseRupeesToMinor("12.345")).toThrow();
    expect(() => parseRupeesToMinor("abc")).toThrow();
  });
});
