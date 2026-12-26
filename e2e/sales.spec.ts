import { DEMO_CHANNEL_API_KEY } from "../src/db/seed-data";
import { expect, loginAs, test } from "./fixtures";

test.describe("order-to-ship across two roles", () => {
  test("sales creates and confirms an order, warehouse packs and ships it", async ({ page }) => {
    // --- Sales executive ---
    await loginAs(page, "sales@aurora.test");
    await page.goto("/sales/orders/new");
    await page.getByLabel("Channel", { exact: true }).selectOption({ label: "General Trade (Distributors)" });
    await page
      .getByLabel("Customer (required)")
      .selectOption({ label: "Shree Ganesh Distributors (DST-MUM-01)" });
    await page.getByLabel("Product 1").selectOption({ label: "Crunchy Masala Chips 50g (SNK-CHIP-50)" });
    await page.getByLabel("Quantity 1").fill("96");
    await page.getByRole("button", { name: "Save as draft" }).click();

    await expect(page).toHaveURL(/\/sales\/orders\/[0-9a-f-]{36}$/);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toContainText(/SO-\d{4}-\d{6}/);
    await expect(heading).toContainText("draft");
    // ₹16.00 x 96 = ₹1,536.00 + 12% GST (CGST+SGST: Maharashtra -> Maharashtra)
    await expect(page.getByText("CGST + SGST")).toBeVisible();
    await expect(page.getByText("₹1,720.32").first()).toBeVisible();

    await page.getByRole("button", { name: "Confirm & reserve stock" }).click();
    await expect(heading).toContainText("confirmed");
    // Batch allocations are shown (exact FEFO order is asserted in unit + integration tests).
    await expect(page.getByText(/B\d+[AB], \d+ units, expires \d+ \w+ \d{4}/).first()).toBeVisible();
    // Sales may not ship — that's the warehouse's job.
    await expect(page.getByRole("button", { name: "Mark packed" })).toHaveCount(0);
    const orderUrl = page.url();

    // --- Warehouse ---
    await page.getByRole("button", { name: "Sign out" }).click();
    await loginAs(page, "warehouse@aurora.test");
    await page.goto(orderUrl);
    await page.getByRole("button", { name: "Mark packed" }).click();
    await expect(heading).toContainText("packed");
    await page.getByRole("button", { name: "Ship" }).click();
    await expect(heading).toContainText("shipped");
    await expect(page.getByText("Shipped by Wasim Warehouse")).toBeVisible();
  });
});

test.describe("marketplace webhook", () => {
  const order = {
    externalRef: "E2E-AMZ-0001",
    shipTo: { name: "Test Buyer", line1: "1 Test St", city: "Mumbai", stateCode: "27", pincode: "400001" },
    lines: [{ sku: "BEV-MANGO-200", qty: 3 }],
  };

  test("rejects a bad API key", async ({ request }) => {
    const res = await request.post("/api/channels/AMZ/orders", {
      data: order,
      headers: { "x-api-key": "nope" },
    });
    expect(res.status()).toBe(401);
  });

  test("validates the payload", async ({ request }) => {
    const res = await request.post("/api/channels/AMZ/orders", {
      data: { ...order, lines: [] },
      headers: { "x-api-key": DEMO_CHANNEL_API_KEY },
    });
    expect(res.status()).toBe(422);
  });

  test("creates once (201) and replays idempotently (200)", async ({ request, page }) => {
    const headers = { "x-api-key": DEMO_CHANNEL_API_KEY };
    const first = await request.post("/api/channels/AMZ/orders", { data: order, headers });
    expect(first.status()).toBe(201);
    const body = await first.json();
    expect(body).toMatchObject({ status: "confirmed", created: true });

    const retry = await request.post("/api/channels/AMZ/orders", { data: order, headers });
    expect(retry.status()).toBe(200);
    expect((await retry.json()).id).toBe(body.id);

    await loginAs(page, "ops@aurora.test");
    await page.goto("/sales/orders?channel=AMZ");
    await expect(page.getByText("E2E-AMZ-0001")).toHaveCount(1);
  });
});
