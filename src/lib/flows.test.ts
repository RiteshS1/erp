import { describe, expect, it } from "vitest";
import { poActions } from "@/modules/purchasing/state";
import { availableActions } from "@/modules/sales/state";
import { PURCHASE_FLOW, SALES_FLOW, TRANSFER_FLOW } from "./flows";

// The explanations must not drift from the real state machines.
describe("flow descriptions match the state machines", () => {
  it("a sales stage promises a next step exactly when one exists", () => {
    for (const s of SALES_FLOW.stages) {
      const canAdvance = availableActions(s.status as never).some((a) => a !== "cancel");
      expect(!!s.next, s.status).toBe(canAdvance);
    }
  });
  it("a purchase stage promises a next step exactly when one exists", () => {
    for (const s of PURCHASE_FLOW.stages) {
      expect(!!s.next, s.status).toBe(poActions(s.status as never).some((a) => a !== "cancel"));
    }
  });
  it("only the last transfer stage is final", () => {
    expect(TRANSFER_FLOW.stages.map((s) => !!s.next)).toEqual([true, true, false]);
  });
});
