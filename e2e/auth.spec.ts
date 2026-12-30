import { expect, loginAs, signOut, test } from "./fixtures";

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

  test("repeated wrong passwords are blocked, for that account only", async ({ page }) => {
    await page.goto("/login");
    const attempt = async () => {
      await page.getByLabel("Work email").fill("nobody@aurora.test");
      await page.getByLabel("Password").fill("not-the-password");
      const done = page.waitForResponse((r) => r.request().method() === "POST");
      await page.getByRole("button", { name: "Sign in" }).click();
      await done;
      await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
    };
    for (let i = 0; i < 8; i++) await attempt();
    await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password." })).toBeVisible();
    await attempt();
    await expect(page.getByRole("alert").filter({ hasText: "Too many attempts." })).toBeVisible();
    await loginAs(page, "viewer@aurora.test");
  });

  test("responses carry security headers and robots.txt is public", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
  });

  test("unknown pages and malformed links show a way back", async ({ page }) => {
    await loginAs(page, "admin@aurora.test");
    for (const path of [
      "/no-such-page",
      "/sales/orders/not-an-id",
      "/purchasing/orders/not-an-id",
      "/inventory/transfers/not-an-id",
      "/sales/orders/00000000-0000-4000-8000-000000000000",
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
    }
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
    await signOut(page);
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
