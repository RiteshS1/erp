import { expect, loginAs, test } from "./fixtures";

test.describe("inventory", () => {
  test("warehouse transfers stock from the central DC to a regional DC", async ({ page }) => {
    await loginAs(page, "warehouse@aurora.test");
    await page.goto("/inventory/transfers/new");
    await page.getByLabel("From", { exact: true }).selectOption({ label: "Bhiwandi Central DC" });
    await page.getByLabel("To", { exact: true }).selectOption({ label: "Delhi Regional DC" });
    await page.getByLabel("Product 1").selectOption({ label: "Assam Premium Tea 250g (BEV-TEA-250)" });
    await page.getByLabel("Quantity 1").fill("40");
    await page.getByRole("button", { name: "Create draft transfer" }).click();

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toContainText(/ST-\d{4}-\d{6}/);
    await expect(heading).toContainText("draft");

    await page.getByRole("button", { name: "Dispatch" }).click();
    await expect(heading).toContainText("in transit");
    await expect(page.getByText(/This stock has left the source/)).toBeVisible();
    await expect(page.getByText("Dispatched batches")).toBeVisible();

    await page.getByRole("button", { name: "Receive at destination" }).click();
    await expect(heading).toContainText("received");

    await page.goto("/inventory/movements?q=BEV-TEA-250");
    const ledger = page.getByRole("table");
    await expect(ledger.getByText("transfer in").first()).toBeVisible();
    await expect(ledger.getByText("transfer out").first()).toBeVisible();
  });

  test("adjustments require a batch and land in the ledger with a reason", async ({ page }) => {
    await loginAs(page, "warehouse@aurora.test");
    await page.goto("/inventory/adjust");
    await page.getByLabel("Product", { exact: true }).selectOption({ label: "Floor Cleaner 1L (HC-FLR-1L)" });
    await page.getByLabel("Warehouse", { exact: true }).selectOption({ label: "Pune Koregaon Park Store" });
    await expect(page.getByLabel("Batch", { exact: true })).toBeEnabled();
    await page.getByLabel("Change in units").fill("-3");
    await page.getByLabel("Reason").selectOption("Damaged in warehouse");
    await page.getByRole("button", { name: "Post adjustment" }).click();
    await expect(page.getByText("Adjusted by -3")).toBeVisible();

    await page.goto("/inventory/movements?type=adjustment");
    await expect(page.getByText("Damaged in warehouse").first()).toBeVisible();
  });

  test("low-stock filter shows only lines below reorder point", async ({ page }) => {
    await loginAs(page, "viewer@aurora.test");
    await page.goto("/inventory/stock?filter=low");
    await expect(page.getByRole("link", { name: "Below reorder point" })).toBeVisible();
    /* Seed puts every 4th SKU below reorder point at the Bengaluru DC. */
    await expect(page.getByRole("cell", { name: "BLR-RDC" }).first()).toBeVisible();
    /* Viewers are read-only. */
    await expect(page.getByRole("link", { name: "Adjust stock" })).toHaveCount(0);
  });

  test("viewer is blocked from the adjust page even by direct URL", async ({ page }) => {
    await loginAs(page, "viewer@aurora.test");
    await page.goto("/inventory/adjust");
    await expect(page).toHaveURL(/\/forbidden/);
  });
});

test("master data and audit screens load for an admin", async ({ page }) => {
  await loginAs(page, "admin@aurora.test");
  for (const [path, text] of [
    ["/master/products", "SNK-CHIP-50"],
    ["/master/warehouses", "Bhiwandi Central DC"],
    ["/master/partners", "FreshMart Supermarkets"],
    ["/master/channels", "/api/channels/AMZ/orders"],
    ["/admin/audit", "Audit log"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByText(text).first()).toBeVisible();
  }
});
