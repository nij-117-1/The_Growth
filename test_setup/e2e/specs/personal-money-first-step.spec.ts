import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /personal/money-first-step: one yes/no question at a time picks a first ladder. Stops at the first no
// (or "not sure"). Nothing is saved except the optional "Add a money path" button. No model is called.
// Ladder logic: features/money/lib/check.ts (first "no" wins; all "yes" gives "Start investing carefully").

const yes = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "Yes", exact: true });
const no = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "No", exact: true });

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

  test("first run asks the first question only, with a progress line and no result yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await expect(page.getByRole("heading", { name: "Where do I start?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByText("I know roughly what I spent last month")).toBeVisible();
    await expect(yes(page)).toBeVisible();
    await expect(no(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Not sure", exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Know where your money goes" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("answering no to the first question shows the budgeting first step and stops there", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await no(page).click();
    await expect(page.getByRole("heading", { name: "Know where your money goes", level: 3 })).toBeFocused({ timeout: 10_000 });
    await expect(page.getByText("Stopped at question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open My budget" })).toHaveAttribute("href", "/personal/budget");
    await expect(page.getByRole("button", { name: "Yes", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("not sure counts as no and points at the same step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await yes(page).click();
    await page.getByRole("button", { name: "Not sure", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Know where your money goes", level: 3 })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Stopped at question 2 of 8")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("answering yes to all eight shows the investing step; changing the last answer goes back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await expect(page.getByText("Question 1 of 8")).toBeVisible({ timeout: 20_000 });
    for (let i = 0; i < 8; i++) await yes(page).click();
    await expect(page.getByRole("heading", { name: "Start investing carefully", level: 3 })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("All 8 questions answered")).toBeVisible();

    await page.getByRole("button", { name: "Change last answer", exact: true }).click();
    await expect(page.getByText("Question 8 of 8")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Start investing carefully", level: 3 })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("start again returns to question one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/money-first-step");
    await no(page).click();
    await expect(page.getByRole("heading", { name: "Know where your money goes", level: 3 })).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Start again", exact: true }).click();
    await expect(page.getByText("Question 1 of 8")).toBeVisible();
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
