import { expect, loginAs, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await loginAs(page, "admin@aurora.test");
});

test("search follows the typing, keeps focus and can be cleared", async ({ page }) => {
  await page.goto("/sales/orders");
  const search = page.getByRole("textbox", { name: "Search" });
  /* The shortcut is attached on hydration. */
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(search).toBeFocused({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.type("000001");
  await expect(page).toHaveURL(/q=000001/);
  await expect(page.getByRole("table").getByRole("link", { name: /^SO-/ })).toHaveCount(1);
  await expect(search).toBeFocused();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL(/\/sales\/orders$/);
  await expect(search).toBeFocused();
});

test("a filter applies at once and stays while paging", async ({ page }) => {
  await page.goto("/inventory/movements");
  const type = page.getByRole("combobox").last();
  await expect(async () => {
    await type.selectOption({ index: 1 });
    await expect(page).toHaveURL(/type=/, { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/type=.*page=2/);
  await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/inventory\/movements$/);
});

test("page size and pages past the end", async ({ page }) => {
  await page.goto("/sales/orders?page=9999");
  await expect(page.getByText(/^Showing 1 to 25 of/)).toBeVisible();
  await page.getByRole("group", { name: "Rows per page" }).getByRole("link", { name: "50" }).click();
  await expect(page).toHaveURL(/size=50/);
  await expect(page.getByText(/^Showing 1 to 50 of/)).toBeVisible();
});

for (const [path, term] of [
  ["/purchasing/orders", "PO-"],
  ["/inventory/transfers", "ST-"],
  ["/admin/audit", "zzz"],
  ["/inventory/stock", "CHIP"],
] as const) {
  test(`${path} can be searched`, async ({ page }) => {
    await page.goto(`${path}?q=${term}`);
    const rows = page.getByRole("table").getByRole("row");
    if (term === "zzz") await expect(page.getByText(/No activity matches/)).toBeVisible();
    else await expect(rows.nth(1)).toContainText(term);
  });
}
