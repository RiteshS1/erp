import type { Page } from "@playwright/test";
import { expect, loginAs, sidewaysOverflow, signOut, test } from "./fixtures";

async function createCompany(
  page: Page,
  options: { industry: string; name: string; role: string; color?: string },
) {
  await page.goto("/setup");
  /* Retried because a click before hydration is lost. */
  await expect(async () => {
    await page.getByRole("radio", { name: new RegExp(`^${options.industry}`) }).check();
    await page.getByRole("radio", { name: new RegExp(`^${options.role}`) }).check();
    await expect(
      page.getByRole("button", { name: `Create and open as ${options.role.toLowerCase()}` }),
    ).toBeVisible({
      timeout: 500,
    });
  }).toPass({ timeout: 10_000 });
  await page.getByLabel("Company name").fill(options.name);
  if (options.color) await page.getByLabel("Colour code").fill(options.color);
  await page.getByRole("button", { name: /^Create and open as/ }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

const brand = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--brand").trim());

test("the landing page is public and follows one order through the building", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("region", { name: "Follow one order through the building" });
  await expect(async () => {
    await demo.getByRole("button", { name: "Sales: confirm the order" }).click({ timeout: 500 });
    await expect(demo.getByText("768 to sell")).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await demo.getByRole("button", { name: "Warehouse: pack it" }).click();
  await demo.getByRole("button", { name: "Warehouse: ship it" }).click();
  await expect(demo.getByText("₹14,592 sold today")).toBeVisible();
  await demo.getByRole("button", { name: "Purchasing: order more" }).click();
  await demo.getByRole("button", { name: "Finance: approve the purchase" }).click();
  await demo.getByRole("button", { name: "Warehouse: count it in" }).click();
  await expect(demo.getByText("1,632 on the shelf")).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Set up your company" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Set up your company");
});

test("the doors in the footer open an industry template", async ({ page }) => {
  const doors = page.getByRole("contentinfo");
  await page.goto("/");
  await doors.getByRole("link", { name: "Pharmacy" }).click();
  await expect(page.getByRole("radio", { name: /^Pharmacy/ })).toBeChecked();
  await doors.getByRole("link", { name: "Fashion" }).click();
  await expect(page.getByRole("radio", { name: /^Fashion/ })).toBeChecked();
});

test("landing and setup fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ["/", "/setup", "/login"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await sidewaysOverflow(page), path).toBe(0);
  }
});

test("a visitor sets up a branded company, enters as a role and switches to another", async ({ page }) => {
  await createCompany(page, {
    industry: "Pharmacy",
    name: "Nila Health",
    role: "Warehouse",
    color: "#0f766e",
  });
  await expect(page.getByTestId("company-name").first()).toHaveText("Nila Health");
  await expect(page).toHaveTitle("Today | Nila Health");
  expect(await brand(page)).toBe("#0f766e");
  await expect(page.getByRole("heading", { name: "Your role: warehouse at Nila Health" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Medicines" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Company settings" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Account:/ }).click();
  await page.getByRole("button", { name: /^Finance/ }).click();
  await expect(page.getByRole("heading", { name: "Your role: finance at Nila Health" })).toBeVisible();

  await signOut(page);
  await expect(page.getByRole("heading", { name: "Return to Nila Health" })).toBeVisible();
});

test("an administrator changes branding and the approval limit", async ({ page }) => {
  await createCompany(page, { industry: "Fashion", name: "Loom House", role: "Admin" });
  await page.goto("/settings");
  await expect(async () => {
    await page.getByLabel("Company name").fill("Loom and Co");
    await page.getByLabel("Approval limit in rupees").fill("5000");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
  await expect(page.getByTestId("company-name").first()).toHaveText("Loom and Co");
  await page.goto("/admin/audit");
  await expect(page.getByRole("cell", { name: "Update" }).first()).toBeVisible();
});

test("companies cannot open each other's records", async ({ page }) => {
  await loginAs(page, "admin@aurora.test");
  await page.goto("/sales/orders");
  await page.getByRole("table").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/sales\/orders\/[0-9a-f-]{36}$/);
  const orderUrl = page.url();
  await signOut(page);
  await createCompany(page, { industry: "Electronics", name: "Volt Depot", role: "Admin" });
  await page.goto(orderUrl);
  await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
  await page.goto("/master/products");
  await expect(page.getByText("SNK-CHIP-50")).toHaveCount(0);
});
