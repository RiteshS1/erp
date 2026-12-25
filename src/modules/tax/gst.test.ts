import { describe, expect, it } from "vitest";
import { calculateDocument, calculateLine } from "./gst";

describe("GST line calculation", () => {
  it("splits intra-state tax into equal CGST and SGST", () => {
    const r = calculateLine({ qty: 10, unitPriceMinor: 5000, gstRateBps: 1800 }, { intraState: true });
    expect(r).toEqual({
      lineSubtotal: 50000,
      cgst: 4500,
      sgst: 4500,
      igst: 0,
      taxAmount: 9000,
      lineTotal: 59000,
    });
  });

  it("charges IGST for inter-state supply", () => {
    const r = calculateLine({ qty: 10, unitPriceMinor: 5000, gstRateBps: 1800 }, { intraState: false });
    expect(r.igst).toBe(9000);
    expect(r.cgst + r.sgst).toBe(0);
  });

  it("keeps CGST + SGST equal to total tax when tax is an odd number of paise", () => {
    const r = calculateLine({ qty: 1, unitPriceMinor: 105, gstRateBps: 500 }, { intraState: true });
    expect(r.taxAmount).toBe(5);
    expect(r.cgst + r.sgst).toBe(5);
  });

  it("applies discount before tax", () => {
    const r = calculateLine(
      { qty: 2, unitPriceMinor: 10000, discountBps: 1000, gstRateBps: 1200 },
      { intraState: false },
    );
    expect(r.lineSubtotal).toBe(18000);
    expect(r.taxAmount).toBe(2160);
  });

  it("rejects invalid input", () => {
    expect(() => calculateLine({ qty: 0, unitPriceMinor: 1, gstRateBps: 0 }, { intraState: true })).toThrow();
    expect(() =>
      calculateLine({ qty: 1.5, unitPriceMinor: 1, gstRateBps: 0 }, { intraState: true }),
    ).toThrow();
    expect(() =>
      calculateLine({ qty: 1, unitPriceMinor: 1, discountBps: 20000, gstRateBps: 0 }, { intraState: true }),
    ).toThrow();
  });

  it("totals a document as the sum of its lines", () => {
    const doc = calculateDocument(
      [
        { qty: 1, unitPriceMinor: 10000, gstRateBps: 500 },
        { qty: 3, unitPriceMinor: 2000, gstRateBps: 1800 },
      ],
      { intraState: true },
    );
    expect(doc.subtotal).toBe(16000);
    expect(doc.taxTotal).toBe(500 + 1080);
    expect(doc.grandTotal).toBe(doc.subtotal + doc.taxTotal);
  });
});
