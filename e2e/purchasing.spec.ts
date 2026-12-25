import { NAV } from "../src/components/shell/nav-config";
import { expect, loginAs, test } from "./fixtures";

test("procure-to-pay: buyer raises, finance approves, warehouse receives", async ({ page }) => {
  // --- Buyer ---
  await loginAs(page, "purchasing@aurora.test");
  await page.goto("/purchasing/orders/new");
  await page.getByLabel("Supplier").selectOption({ label: "Krunch Foods Pvt Ltd" });
  await page.getByLabel("Deliver to").selectOption({ label: "BLR-RDC — Bengaluru Regional DC" });
  await page.getByRole("button", { name: "Fill from low stock" }).click();
  await expect(page.getByText(/Added \d+ low-stock products/)).toBeVisible();
  await page.getByRole("button", { name: "Save draft PO" }).click();

  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toContainText(/PO-\d{4}-\d{6}/);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(heading).toContainText("pending approval");
  // The buyer cannot approve their own PO.
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
  const poUrl = page.url();

  // --- Finance ---
  await page.getByRole("button", { name: "Sign out" }).click();
  await loginAs(page, "finance@aurora.test");
  await page.goto(poUrl);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(heading).toContainText("approved");
  await expect(page.getByText("Receive goods (GRN)")).toHaveCount(0); // finance doesn't receive goods

  // --- Warehouse: partial receipt of one line ---
  await page.getByRole("button", { name: "Sign out" }).click();
  await loginAs(page, "warehouse@aurora.test");
  await page.goto(poUrl);
  const qtyInputs = page.getByLabel(/^Receive /);
  const count = await qtyInputs.count();
  for (let i = 0; i < count; i++) await qtyInputs.nth(i).fill("0"); // receive only one line
  await page.getByLabel("Receive SNK-CHIP-50").fill("480");
  await page.getByLabel("Batch SNK-CHIP-50").fill("KRN-E2E-01");
  await page.getByLabel("Expiry SNK-CHIP-50").fill("2027-06-30");
  await page.getByRole("button", { name: "Post goods receipt" }).click();
  await expect(page.getByText(/GRN-\d{4}-\d{6} posted/)).toBeVisible();
  await expect(heading).toContainText("partially received");
  await expect(page.getByText("KRN-E2E-01", { exact: true })).toBeVisible(); // in the GRN table
  await expect(page.getByLabel("Batch SNK-CHIP-50")).toHaveValue(""); // form reset after posting
});

test("every sidebar link opens for an admin (no dead links)", async ({ page }) => {
  await loginAs(page, "admin@aurora.test");
  for (const item of NAV.flatMap((g) => g.items)) {
    const res = await page.goto(item.href);
    expect(res?.status(), item.href).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
