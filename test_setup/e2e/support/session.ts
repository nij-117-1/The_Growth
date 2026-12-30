import { expect, type Page } from "@playwright/test";
import { TEST_PASSWORD } from "./constants.mjs";

/** Signs in through the real login form as one fake account, then waits for the app to load. */
export async function signIn(page: Page, username: string): Promise<void> {
  await page.goto("/login");
  // Wait until the login form has hydrated. A click before that can submit the form natively (GET).
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
}
