import type { Page } from "@playwright/test";
import { expect, loginAs, test } from "./fixtures";

/** The shortcut works once React has hydrated, so press until the dialog answers. */
async function openQuickFind(page: Page) {
  const box = page.getByRole("combobox", { name: "Find" });
  await expect(async () => {
    await page.keyboard.press("ControlOrMeta+k");
    await expect(box).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  return box;
}

test("a demo role button signs in without typing", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Finance" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByTestId("current-user")).toHaveText("Farah Finance");
});

test("jargon explains itself by keyboard, and Escape closes it", async ({ page }) => {
  await loginAs(page, "viewer@aurora.test");
  await page.goto("/inventory/stock");
  const tip = page.getByRole("tooltip");
  await page.getByRole("button", { name: "Available" }).focus();
  await expect(tip).toContainText("On hand minus reserved");
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
});

test("quick find opens a document by number", async ({ page }) => {
  await loginAs(page, "sales@aurora.test");
  await (await openQuickFind(page)).fill("000001");
  await page.getByRole("option", { name: /SO-\d{4}-000001/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("000001");
});

test("quick find never shows records the role cannot open", async ({ page }) => {
  await loginAs(page, "sales@aurora.test"); // sales has no purchasing access
  await (await openQuickFind(page)).fill("PO-20");
  await expect(page.getByText(/Nothing matches/)).toBeVisible();
});

test("cancelling an order asks for a reason and keeps it", async ({ page }) => {
  await loginAs(page, "sales@aurora.test");
  await page.goto("/sales/orders?status=draft");
  await page.getByRole("table").getByRole("link").first().click();
  await page.getByRole("button", { name: "Cancel order" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Reason").fill("Customer changed their mind");
  await dialog.getByRole("button", { name: "Cancel order" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("cancelled");
  await expect(page.getByText("This order was cancelled.")).toBeVisible();
});

test("the menu works on a phone and pages do not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await loginAs(page, "admin@aurora.test");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Products" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Products");
  for (const path of ["/dashboard", "/sales/orders", "/inventory/stock", "/purchasing/orders/new", "/help"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});

test("the tab icon is served to signed-out visitors", async ({ request }) => {
  const res = await request.get("/icon.svg", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
});
