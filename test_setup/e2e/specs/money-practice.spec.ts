import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Money Practice Month is a five-step game with invented person "Asha". Every choice is a plain button.
// Nothing here calls a model: finishing the month only records an activity entry.
// Expected numbers come from features/money/lib/practice.ts (start: 700 to spend, 100 saved, 400 on card).

/** The value shown next to a label in the balance list, e.g. "To spend" -> "700". */
function balance(page: import("@playwright/test").Page, label: string) {
  return page.locator("dl > div", { has: page.locator("dt", { hasText: label, exact: true }) }).locator("dd");
}

test.describe("/money/practice", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e230");
  });

  test("the page loads, shows its heading and the money tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    await expect(page.getByRole("heading", { name: "Practice month", level: 1 })).toBeVisible({ timeout: 20_000 });
    const nav = page.getByRole("navigation", { name: "Money" });
    await expect(nav.getByRole("link", { name: "Start" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Practice month", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Calculators" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "My budget" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run starts at Pay day with three choices and the starting balances", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    await expect(page.getByText("Step 1 of 5")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Pay day" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Put 100 into savings now" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Pay 150 off the card" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Keep it all for spending and see" })).toBeEnabled();
    await expect(balance(page, "To spend")).toHaveText("700");
    await expect(balance(page, "Savings")).toHaveText("100");
    await expect(balance(page, "Card debt")).toHaveText("400");
    await expectHealthy(page, problems);
  });

  test("a choice shows its note and moves on to the next step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    await page.getByRole("button", { name: "Put 100 into savings now" }).click();
    await expect(page.getByText("Saving first means the month is planned around what is left.")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Step 2 of 5")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Week 1: food" })).toBeVisible();
    await expect(balance(page, "To spend")).toHaveText("600");
    await expect(balance(page, "Savings")).toHaveText("200");
    await expectHealthy(page, problems);
  });

  test("a full month with no borrowing ends with the balance left over and interest", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    // Pay day keep (0), food plan (160), ignore scam (0), repair phone (90), invite round (25) => 700-160-90-25 = 425.
    // Card 400 + 2% interest (8) = 408.
    await page.getByRole("button", { name: "Keep it all for spending and see" }).click();
    await page.getByRole("button", { name: "Plan meals and shop once: 160" }).click();
    await page.getByRole("button", { name: "Ignore it and report it" }).click();
    await page.getByRole("button", { name: "Repair it: 90" }).click();
    await page.getByRole("button", { name: "Invite them round instead: 25" }).click();
    await expect(page.getByRole("heading", { name: "Month over" })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Asha reached the next pay day without borrowing, with 425 left over.")).toBeVisible();
    await expect(page.getByText("The card charged 8 interest this month.")).toBeVisible();
    await expect(balance(page, "To spend")).toHaveText("425");
    await expect(balance(page, "Card debt")).toHaveText("408");
    await expectHealthy(page, problems);
  });

  test("running out of money puts the shortfall on the card", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    // 700-100 (save) -300 (takeaways) -200 (send to scam) -600 (new phone) -25 (invite round) = -525 => 525 on card.
    await page.getByRole("button", { name: "Put 100 into savings now" }).click();
    await page.getByRole("button", { name: "Takeaways most nights: 300" }).click();
    await page.getByRole("button", { name: "Send 200" }).click();
    await page.getByRole("button", { name: "New phone: 600" }).click();
    await page.getByRole("button", { name: "Invite them round instead: 25" }).click();
    await expect(page.getByText("The money ran out, so 525 went on the card.")).toBeVisible({ timeout: 10_000 });
    await expect(balance(page, "To spend")).toHaveText("0");
    await expect(balance(page, "Savings")).toHaveText("200");
    await expectHealthy(page, problems);
  });

  test("Play again returns to the first step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/money/practice");
    await page.getByRole("button", { name: "Keep it all for spending and see" }).click();
    await page.getByRole("button", { name: "Plan meals and shop once: 160" }).click();
    await page.getByRole("button", { name: "Ignore it and report it" }).click();
    await page.getByRole("button", { name: "Repair it: 90" }).click();
    await page.getByRole("button", { name: "Invite them round instead: 25" }).click();
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(page.getByText("Step 1 of 5")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("heading", { name: "Pay day" })).toBeVisible();
    await expect(balance(page, "To spend")).toHaveText("700");
    await expectHealthy(page, problems);
  });
});
