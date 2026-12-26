import { test as base, expect, type Page } from "@playwright/test";

/**
 * Shared helpers for browser tests. Tests find things the way a person does, by label and
 * button text, never by CSS class. A redesign then breaks a test only if the wording changes,
 * and an input without a label cannot be tested, which keeps the app accessible.
 */
export const PASSWORD = "Aurora@2026!";

export async function loginAs(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export const test = base;
export { expect };
