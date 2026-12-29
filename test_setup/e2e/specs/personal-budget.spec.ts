import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A month far from today, so it does not clash with any real data on the fake account.
const TEST_MONTH = "2031-03";
const FRESH_MONTH = "2031-04";

/** Opens the budget and waits for the page to settle, so the month change reaches the sheet's state. */
async function openSheet(page: import("@playwright/test").Page, month: string): Promise<void> {
  await page.goto("/personal/budget");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Month").fill(month);
}

test.describe("/personal/budget", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e244");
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
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

    // The saved sheet comes back after a reload.
    await page.reload();
    await openSheet(page, TEST_MONTH);
    await expect(page.getByLabel("Amount for Pay")).toHaveValue("1200");
    await expect(page.getByLabel("Amount for Rent")).toHaveValue("500");

    // Deleting needs two taps.
    const deleteButton = page.getByRole("button", { name: "Delete this month" });
    await deleteButton.click();
    await expect(page.getByRole("button", { name: `Tap again to delete the sheet for ${TEST_MONTH}` })).toBeVisible();
    await page.getByRole("button", { name: `Tap again to delete the sheet for ${TEST_MONTH}` }).click();
    await expect(page.getByRole("status").filter({ hasText: "Deleted." })).toBeVisible();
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
