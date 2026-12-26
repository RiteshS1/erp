import { describe, expect, it } from "vitest";
import { canPo, poActions, statusAfterReceipt, statusAfterSubmit, suggestReorderQty } from "./state";

describe("purchase order rules", () => {
  it("needs approval at or above the threshold", () => {
    expect(statusAfterSubmit(99_999_99, 1_00_000_00)).toBe("approved");
    expect(statusAfterSubmit(1_00_000_00, 1_00_000_00)).toBe("pending_approval");
  });

  it("cannot receive goods against an unapproved PO", () => {
    expect(canPo("draft", "receive")).toBe(false);
    expect(canPo("pending_approval", "receive")).toBe(false);
    expect(canPo("approved", "receive")).toBe(true);
  });

  it("cannot cancel once goods have arrived", () => {
    expect(canPo("partially_received", "cancel")).toBe(false);
    expect(poActions("received")).toEqual([]);
  });

  it("is fully received only when every line is complete", () => {
    expect(
      statusAfterReceipt([
        { qtyOrdered: 10, qtyReceived: 10 },
        { qtyOrdered: 5, qtyReceived: 4 },
      ]),
    ).toBe("partially_received");
    expect(statusAfterReceipt([{ qtyOrdered: 10, qtyReceived: 10 }])).toBe("received");
  });

  it("suggests reorder quantities in whole cases", () => {
    expect(suggestReorderQty(150, 600, 24)).toBe(1056); /* need 1050 -> 44 cases */
    expect(suggestReorderQty(2000, 600, 24)).toBe(0);
    expect(suggestReorderQty(0, 10, 0)).toBe(20);
  });
});
