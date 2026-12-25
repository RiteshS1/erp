import { describe, expect, it } from "vitest";
import { availableActions, canTransition, nextStatus } from "./state";

describe("sales order state machine", () => {
  it("follows the happy path draft -> delivered", () => {
    let s = nextStatus("draft", "confirm")!;
    s = nextStatus(s, "pack")!;
    s = nextStatus(s, "ship")!;
    expect(nextStatus(s, "deliver")).toBe("delivered");
  });

  it("cannot ship an order that was never packed", () => {
    expect(canTransition("confirmed", "ship")).toBe(false);
    expect(nextStatus("draft", "ship")).toBeNull();
  });

  it("cannot cancel after shipping", () => {
    expect(canTransition("shipped", "cancel")).toBe(false);
    expect(canTransition("delivered", "cancel")).toBe(false);
  });

  it("terminal states have no actions", () => {
    expect(availableActions("delivered")).toEqual([]);
    expect(availableActions("cancelled")).toEqual([]);
  });

  it("lists the actions available in each state", () => {
    expect(availableActions("draft")).toEqual(["confirm", "cancel"]);
    expect(availableActions("packed")).toEqual(["ship", "cancel"]);
  });
});
