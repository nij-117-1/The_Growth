import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { TEST_PASSWORD } from "../support/constants.mjs";
import type { Page } from "@playwright/test";

// A month far from today, so it does not clash with any real data on the fake account.
const TEST_MONTH = "2031-03";
const FRESH_MONTH = "2031-04";

/**
 * Same steps as the shared signIn helper, but waits for the login page to finish loading before it submits.
 * On the slow QA dev server the shared helper can click before React hydrates, and the form then submits as a plain GET.
 */
async function signIn(page: Page, username: string): Promise<void> {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await waitForHydration(page);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
}

/** React has attached to the page's inputs. Typing before this can leave the DOM and React state out of step. */
async function waitForHydration(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => [...document.querySelectorAll("input")].some((el) => Object.keys(el).some((key) => key.startsWith("__reactProps")))), { timeout: 60_000 })
    .toBe(true);
}

/** Opens the budget and waits for the page to settle, so the month change reaches the sheet's state. */
async function openSheet(page: import("@playwright/test").Page, month: string): Promise<void> {
  await page.goto("/personal/budget");
  await page.waitForLoadState("networkidle");
  await waitForHydration(page);
  // Exact match: the "Saved months" list has a heading that also contains "Month".
  await page.getByLabel("Month", { exact: true }).fill(month);
}

test.describe("/personal/budget", () => {
  test.beforeEach(async ({ page }) => {
    // qa133 is the QA fake account for this app (the old shared account e2e244 was not on the QA server).
    await signIn(page, "qa133");
  });

  test("the page loads and shows its heading and money tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/budget");
    await expect(page.getByRole("heading", { name: "My budget" })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Money" });
    for (const label of ["Start", "Practice month", "Calculators", "My budget"]) {
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "My budget", exact: true })).toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);
  });

  test("a money tab opens its page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/budget");
    await page.getByRole("navigation", { name: "Money" }).getByRole("link", { name: "Calculators", exact: true }).click();
    await expect(page).toHaveURL(/\/personal\/calculators/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty month starts with the starter lines and blocks an empty save", async ({ page }) => {
    const problems = watchPage(page);
    await openSheet(page, FRESH_MONTH);
    await expect(page.getByRole("group", { name: "Money in" })).toBeVisible();
    await expect(page.getByLabel("Name of line 1 in money in")).toHaveValue("Pay");
    await expect(page.getByLabel("Name of line 1 in money out")).toHaveValue("Rent");
    await expect(page.getByLabel("Name of line 2 in money out")).toHaveValue("Food");
    await expect(page.getByLabel("Amount for Pay")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Delete this month" })).toHaveCount(0);

    await page.getByRole("button", { name: "Save this month" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Add at least one amount first." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("entering amounts shows the totals, and the sheet saves and deletes", async ({ page }) => {
    const problems = watchPage(page);
    await openSheet(page, TEST_MONTH);

    await page.getByLabel("Amount for Pay").fill("1200");
    await page.getByLabel("Amount for Rent").fill("500");
    await page.getByLabel("Amount for Food").fill("300");
    await expect(page.getByRole("status").filter({ hasText: "left 400" })).toBeVisible();

    await page.getByRole("button", { name: "Save this month" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible({ timeout: 45_000 });

    // The saved sheet comes back after a reload.
    await page.reload();
    await openSheet(page, TEST_MONTH);
    await expect(page.getByLabel("Amount for Pay")).toHaveValue("1200");
    await expect(page.getByLabel("Amount for Rent")).toHaveValue("500");

    // Deleting needs two taps.
    const deleteButton = page.getByRole("button", { name: "Delete this month" });
    await deleteButton.click();
    // The confirm label uses the month's name ("March 2031"), not the 2031-03 value in the field.
    await expect(page.getByRole("button", { name: "Tap again to delete the sheet for March 2031" })).toBeVisible();
    await page.getByRole("button", { name: "Tap again to delete the sheet for March 2031" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Deleted." })).toBeVisible({ timeout: 45_000 });
    await expectHealthy(page, problems);
  });

  test("a saved month is listed with what was left, and the list reopens it", async ({ page }) => {
    const problems = watchPage(page);
    const listed = "May 2031";
    await openSheet(page, "2031-05");
    await page.getByLabel("Amount for Pay").fill("1000");
    await page.getByLabel("Amount for Rent").fill("400");
    await page.getByRole("button", { name: "Save this month" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible({ timeout: 45_000 });

    const row = page.getByRole("button", { name: new RegExp(`^${listed}`) });
    await expect(row).toContainText("600");
    await openSheet(page, FRESH_MONTH);
    await row.click();
    await expect(page.getByLabel("Month", { exact: true })).toHaveValue("2031-05");
    await expect(page.getByLabel("Amount for Rent")).toHaveValue("400");

    // Tidy up the fake month.
    await page.getByRole("button", { name: "Delete this month" }).click();
    await page.getByRole("button", { name: `Tap again to delete the sheet for ${listed}` }).click();
    await expect(page.getByRole("status").filter({ hasText: "Deleted." })).toBeVisible({ timeout: 45_000 });
    await expectHealthy(page, problems);
  });

  test("more going out than coming in shows a warning", async ({ page }) => {
    const problems = watchPage(page);
    await openSheet(page, FRESH_MONTH);
    await page.getByLabel("Amount for Pay").fill("100");
    await page.getByLabel("Amount for Rent").fill("250");
    await expect(page.getByRole("status").filter({ hasText: "left -150" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "More goes out than comes in." })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
