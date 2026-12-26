import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatRupees, humanize, plural } from "./format";

describe("format", () => {
  it("shows date-only values on the same calendar day in any time zone", () => {
    expect(formatDate("2027-04-12")).toBe("12 Apr 2027");
    expect(formatDate(null)).toBe("Not set");
  });
  it("renders timestamps in Indian time, not server time", () => {
    /* 20:30 UTC on the 25th is 02:00 on the 26th in India. */
    expect(formatDateTime(new Date("2026-12-25T20:30:00Z"))).toMatch(/^26 Dec, 2:00/);
  });
  it("groups rupees the Indian way without paise", () => {
    expect(formatRupees(37_96_315_20)).toBe("₹37,96,315");
  });
  it("pluralises and humanises", () => {
    expect(plural(1, "order")).toBe("1 order");
    expect(plural(1200, "batch", "batches")).toBe("1,200 batches");
    expect(humanize("partially_received")).toBe("partially received");
  });
});
