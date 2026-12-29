import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Money Calculators: three plain sums (debt payoff, loan cost, savings growth). The app does the sums, not AI.
// Nothing here is saved and nothing calls a model. Expected numbers come from features/money/lib/calc.ts.
// Growth defaults: 0 already saved, 100 a month, 5% a year, 10 years -> 12,000 paid in, 15,528.23 total.
// Loan defaults: 1000 at 20% over 12 months -> 92.63 a month, 111.61 interest.

/** A calculator section, found by its heading. */
function section(page: Page, heading: string) {
  return page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) });
}

test.describe("/personal/calculators", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e245");
  });

  test("the page loads, shows its heading and the money tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await expect(page.getByRole("heading", { name: "Calculators", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("The sums are done by the app, not by AI.")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Money" });
    await expect(nav.getByRole("link", { name: "Calculators", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Start" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Practice month", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "My budget" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the three calculators and says nothing is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await expect(page.getByText("Nothing on this page is saved, so it is not stored or shared.")).toBeVisible({ timeout: 20_000 });
    await expect(section(page, "Which debt first?")).toBeVisible();
    await expect(section(page, "What a loan costs")).toBeVisible();
    await expect(section(page, "Savings growth")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("savings growth shows the default result and updates when a number changes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    const growth = section(page, "Savings growth");
    const status = growth.getByRole("status");
    await expect(status).toContainText("12,000");
    await expect(status).toContainText("15,528.23");
    await growth.getByLabel("Added each month", { exact: true }).fill("0");
    await expect(status).toContainText("You put in 0");
    await expect(growth.getByText("A steady rate is an assumption.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("loan cost shows the default monthly payment and interest, and asks for a month when it is zero", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    const loan = section(page, "What a loan costs");
    const status = loan.getByRole("status");
    await expect(status).toContainText("92.63");
    await expect(status).toContainText("111.61");
    await loan.getByLabel("Months to repay", { exact: true }).fill("0");
    await expect(status).toHaveText("Enter at least one month.");
    await expectHealthy(page, problems);
  });

  test("debt payoff is empty until a debt has a balance, then compares two orders", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    const payoff = section(page, "Which debt first?");
    // Empty state: no comparison is shown yet.
    await expect(payoff.getByRole("heading", { name: "Highest interest rate first" })).toHaveCount(0);
    await expect(payoff.getByRole("button", { name: "Add a debt" })).toBeEnabled();

    await payoff.getByLabel("Name of debt 1").fill("Invented Card");
    await payoff.getByLabel("Still owed").nth(0).fill("1000");
    await payoff.getByLabel("Yearly interest %").nth(0).fill("20");
    await payoff.getByLabel("Minimum a month").nth(0).fill("50");
    await payoff.getByLabel("Name of debt 2").fill("Invented Loan");
    await payoff.getByLabel("Still owed").nth(1).fill("500");
    await payoff.getByLabel("Yearly interest %").nth(1).fill("5");
    await payoff.getByLabel("Minimum a month").nth(1).fill("25");

    await expect(payoff.getByRole("heading", { name: "Highest interest rate first" })).toBeVisible();
    await expect(payoff.getByRole("heading", { name: "Smallest balance first" })).toBeVisible();
    await expect(payoff.getByText("24 months, 247.98 interest.").first()).toBeVisible();
    await expect(payoff.getByText("Cleared in order: Invented Loan (month 21), Invented Card (month 24)").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Practice month tab opens from the calculators page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await expect(page.getByRole("heading", { name: "Calculators", level: 1 })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("navigation", { name: "Money" }).getByRole("link", { name: "Practice month", exact: true }).click();
    await expect(page).toHaveURL(/\/money\/practice/);
    await expect(page.getByRole("heading", { name: "Practice month", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
