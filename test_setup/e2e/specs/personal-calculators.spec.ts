import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Money Calculators: three plain sums (debt payoff, loan cost, savings growth), one shown at a time.
// Nothing here is saved and nothing calls a model. Expected numbers come from features/money/lib/calc.ts.
// Growth defaults: 0 already saved, 100 a month, 5% a year, 10 years -> 12,000 paid in, 15,528.23 total.
// Loan defaults: 1000 at 20% over 12 months -> 92.63 a month, 111.61 interest.

/** A calculator panel, found by its heading. */
function section(page: Page, heading: string) {
  return page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) });
}

/** The visible result beside the inputs. Hidden panels are not in the accessibility tree, so this finds the open one. */
function result(page: Page) {
  return page.getByRole("complementary", { name: "Result" });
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

  test("offers the three sums one at a time and says nothing is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await expect(page.getByText("Nothing on this page is saved, so it is not stored or shared.")).toBeVisible({ timeout: 20_000 });
    const choice = page.getByRole("group", { name: "What do you want to work out?" });
    await expect(choice.getByRole("button", { name: "Debts" })).toHaveAttribute("aria-pressed", "true");
    await expect(section(page, "Which debt first?")).toBeVisible();
    await expect(section(page, "What a loan costs")).toHaveCount(0);
    await choice.getByRole("button", { name: "Loan" }).click();
    await expect(section(page, "What a loan costs")).toBeVisible();
    await expect(section(page, "Which debt first?")).toBeHidden();
    await choice.getByRole("button", { name: "Savings" }).click();
    await expect(section(page, "Savings growth")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("savings growth shows the default result and updates when a number changes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await page.getByRole("group", { name: "What do you want to work out?" }).getByRole("button", { name: "Savings" }).click();
    const growth = section(page, "Savings growth");
    await expect(result(page).getByRole("status")).toContainText("12,000");
    await expect(result(page).getByRole("status")).toContainText("15,528.23");
    await growth.getByLabel("Added each month", { exact: true }).fill("0");
    await expect(result(page).getByRole("status")).toContainText("You put in 0");
    await expect(result(page).getByText("A steady rate is an assumption.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("loan cost shows the default monthly payment and interest, and asks for a month when it is zero", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await page.getByRole("group", { name: "What do you want to work out?" }).getByRole("button", { name: "Loan" }).click();
    const loan = section(page, "What a loan costs");
    const status = result(page).getByRole("status");
    await expect(status).toContainText("92.63");
    await expect(status).toContainText("111.61");
    await loan.getByLabel("Months to repay", { exact: true }).fill("0");
    await expect(status).toHaveText("Enter at least one month.");
    await expectHealthy(page, problems);
  });

  test("a negative number is flagged and counted as 0", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    await page.getByRole("group", { name: "What do you want to work out?" }).getByRole("button", { name: "Savings" }).click();
    const growth = section(page, "Savings growth");
    await growth.getByLabel("Yearly rate %", { exact: true }).fill("-1");
    await expect(growth.getByLabel("Yearly rate %", { exact: true })).toHaveAttribute("aria-invalid", "true");
    await expect(growth.getByText("Enter 0 or more.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("debt payoff offers example numbers, then compares two orders", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    const payoff = section(page, "Which debt first?");
    // Empty state: an example to start from, and no comparison yet.
    await expect(result(page).getByRole("heading", { name: "Highest interest rate first" })).toHaveCount(0);
    await expect(payoff.getByRole("button", { name: "Add a debt" })).toBeEnabled();
    await payoff.getByRole("button", { name: "Try example numbers" }).click();
    await expect(result(page).getByRole("heading", { name: "Highest interest rate first" })).toBeVisible();
    await expect(result(page).getByText("Highest interest rate first saves 36.19 in interest.")).toBeVisible();
    await expect(result(page).getByText("Cleared in order: Example card (month 12), Example loan (month 13)").first()).toBeVisible();
    await expect(payoff.getByLabel("Extra you can pay each month")).toHaveValue("50");
    await expectHealthy(page, problems);
  });

  test("debt payoff compares the two orders for numbers typed by hand", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/calculators");
    const payoff = section(page, "Which debt first?");
    const first = payoff.getByRole("group", { name: "Debt 1" });
    const second = payoff.getByRole("group", { name: "Debt 2" });
    await first.getByLabel("Name (optional)").fill("Invented Card");
    await first.getByLabel("Still owed").fill("1000");
    await first.getByLabel("Yearly interest %").fill("20");
    await first.getByLabel("Minimum a month").fill("50");
    await second.getByLabel("Name (optional)").fill("Invented Loan");
    await second.getByLabel("Still owed").fill("500");
    await second.getByLabel("Yearly interest %").fill("5");
    await second.getByLabel("Minimum a month").fill("25");

    await expect(result(page).getByRole("heading", { name: "Highest interest rate first" })).toBeVisible();
    await expect(result(page).getByRole("heading", { name: "Smallest balance first" })).toBeVisible();
    await expect(result(page).getByText("24 months, 247.98 interest.").first()).toBeVisible();
    await expect(result(page).getByText("Cleared in order: Invented Loan (month 21), Invented Card (month 24)").first()).toBeVisible();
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
