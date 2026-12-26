import { describe, expect, it } from "vitest";
import { BRAND_COLORS, contrast, monogram, readableInk } from "./theme";

describe("brand colours", () => {
  it("puts dark text on light colours and white text on dark ones", () => {
    expect(readableInk("#ffc717")).toBe("#18191b");
    expect(readableInk("#1d4ed8")).toBe("#ffffff");
  });

  it("keeps text readable on every preset and on arbitrary colours", () => {
    const grey = Array.from({ length: 256 }, (_, i) => `#${i.toString(16).padStart(2, "0").repeat(3)}`);
    for (const c of BRAND_COLORS.map((b) => b.value))
      expect(contrast(c, readableInk(c)), c).toBeGreaterThanOrEqual(4.5);
    for (const c of grey) expect(contrast(c, readableInk(c)), c).toBeGreaterThanOrEqual(4);
  });

  it("derives a monogram", () => {
    expect(monogram("Harvest Pantry Pvt Ltd")).toBe("HP");
    expect(monogram("acme")).toBe("A");
    expect(monogram("  ")).toBe("?");
  });
});
