import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /personal/money-first-step: eight yes/no questions pick a first ladder. Nothing is saved except the
// optional "Add a money path" button. No model is called on this page.
// Ladder logic: features/money/lib/check.ts (first "no" wins; all "yes" gives "Start investing carefully").

test.describe("/personal/money-first-step", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e257");
  });

  test("the page loads, shows its heading and the money tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await expect(page.getByRole("heading", { name: "Money", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Find your first step, then practise before using real money.")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Money" });
    await expect(nav.getByRole("link", { name: "Start" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Practice month" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Calculators" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "My budget" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run shows eight unticked questions and no result yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await expect(page.getByRole("heading", { name: "Where do I start?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("checkbox")).toHaveCount(8);
    await expect(page.getByRole("checkbox").first()).not.toBeChecked();
    await expect(page.getByRole("button", { name: "Show my first step" })).toBeEnabled();
    await expect(page.getByRole("status").filter({ hasText: "Start with" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("answering no to the first question shows the budgeting first step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await page.getByRole("button", { name: "Show my first step" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Start with" })).toContainText("Know where your money goes", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("ticking every question shows the investing step, and changing an answer hides it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    const boxes = page.getByRole("checkbox");
    await expect(boxes).toHaveCount(8, { timeout: 20_000 });
    for (let i = 0; i < 8; i++) await boxes.nth(i).check();
    await page.getByRole("button", { name: "Show my first step" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Start with" })).toContainText("Start investing carefully", { timeout: 10_000 });

    // Un-ticking the second question should point to the budgeting step and clear the old result until resubmitted.
    await boxes.nth(1).uncheck();
    await expect(page.getByRole("status").filter({ hasText: "Start with" })).toHaveCount(0);
    await page.getByRole("button", { name: "Show my first step" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Start with" })).toContainText("Know where your money goes", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("adding a money path shows a confirmation with a link to the path map", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await page.getByRole("button", { name: "Add a money path" }).click();
    await expect(page.getByText("Your money path is ready.")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: "Open the path map" })).toHaveAttribute("href", "/path/map");
    await expectHealthy(page, problems);
  });

  test("the general money note is shown at the bottom of the page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await expect(page.getByText("General information, not financial, tax or legal advice.", { exact: false })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
