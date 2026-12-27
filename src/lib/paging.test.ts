import { describe, expect, it } from "vitest";
import { hrefWith, idParam, pageWindow, parsePaging, textParam } from "./paging";

describe("paging", () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [1, 9, [1, 2, null, 9]],
    [4, 9, [1, 2, 3, 4, 5, null, 9]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [9, 9, [1, null, 8, 9]],
  ])("page %i of %i", (page, pages, expected) => {
    expect(pageWindow(page, pages)).toEqual(expected);
  });

  it("ignores values that make no sense", () => {
    expect(parsePaging({ page: "-2", size: "7" })).toEqual({ page: 1, pageSize: 25 });
    expect(parsePaging({ page: "1e99", size: "100" })).toEqual({ page: 1, pageSize: 100 });
    expect(parsePaging({ page: "x" }).page).toBe(1);
    expect(idParam("abc")).toBeUndefined();
    expect(textParam("   ")).toBeUndefined();
  });

  it("leaves empty parameters out of the address", () => {
    expect(hrefWith("/a", { q: "x y", b: undefined })).toBe("/a?q=x+y");
    expect(hrefWith("/a", {})).toBe("/a");
  });
});
