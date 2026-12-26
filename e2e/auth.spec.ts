import { expect, loginAs, test } from "./fixtures";

test.describe("authentication & access control", () => {
  test("health endpoint reports the database is up", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBe(true);
    expect(await res.json()).toMatchObject({ status: "ok", db: "up" });
  });

  test("logged-out users are sent to the login page", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Work email").fill("admin@aurora.test");
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    /* (Next.js renders its own empty role="alert" route announcer, so filter by text.) */
    await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password." })).toBeVisible();
  });

  test("admin signs in and sees the dashboard", async ({ page }) => {
    await loginAs(page, "admin@aurora.test");
    await expect(page.getByTestId("current-user")).toHaveText("Asha Admin");
    await expect(page.getByText("Inventory value (at cost)")).toBeVisible();
    await expect(page.getByRole("link", { name: "Audit log" })).toBeVisible();
  });

  test("navigation is filtered by role", async ({ page }) => {
    await loginAs(page, "sales@aurora.test");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Sales orders" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Purchase orders" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Audit log" })).toHaveCount(0);
  });

  test("sign out ends the session", async ({ page }) => {
    await loginAs(page, "viewer@aurora.test");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
