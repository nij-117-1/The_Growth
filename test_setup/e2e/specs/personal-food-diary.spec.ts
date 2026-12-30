import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/personal/food-diary";
const HEADING = { name: "Food diary", exact: true } as const;
const CONSENT_BUTTON = "I understand, start my diary";

/**
 * Opens the diary. The first-run consent notice shows until the fake account agrees, so accept
 * it when it is showing. Does not click any control that calls the AI model.
 */
async function openDiary(page: Page): Promise<void> {
  await page.goto(ROUTE);
  const heading = page.getByRole("heading", HEADING);
  const consent = page.getByText("Before you start", { exact: true });
  await expect(heading.or(consent)).toBeVisible({ timeout: 20_000 });
  if (await consent.isVisible()) {
    await page.getByRole("button", { name: CONSENT_BUTTON }).click();
    await expect(heading).toBeVisible({ timeout: 20_000 });
  }
}

test.describe("/personal/food-diary", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e254");
  });

  test("the page loads and shows its heading or the first-run notice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", HEADING).or(page.getByText("Before you start", { exact: true }))).toBeVisible({
      timeout: 20_000,
    });
    await expectHealthy(page, problems);
  });

  test("first-run notice says what is stored and what goes to the AI model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const consent = page.getByText("Before you start", { exact: true });
    await expect(page.getByRole("heading", HEADING).or(consent)).toBeVisible({ timeout: 20_000 });
    if (await consent.isVisible()) {
      await expect(page.getByText("What is stored:")).toBeVisible();
      await expect(page.getByText("What goes to the AI model:")).toBeVisible();
      await expect(page.getByText("Not medical advice:")).toBeVisible();
      await page.getByRole("button", { name: CONSENT_BUTTON }).click();
    }
    await expect(page.getByRole("heading", HEADING)).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("empty state shows the example meal, the empty week and the supplement hint", async ({ page }) => {
    const problems = watchPage(page);
    await openDiary(page);
    await expect(page.getByText("Nothing logged yet.", { exact: true })).toBeVisible();
    await expect(page.getByText("Breakfast: 2 eggs, 1 slice toast")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add your first meal" })).toBeEnabled();
    await expect(page.getByText("Log food on 3 days to see a short note here.")).toBeVisible();
    await expect(page.getByText("No supplements yet.", { exact: false })).toBeVisible();
    await expect(page.getByText("Log a recent meal again", { exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("add meal and add supplement open the input step; Estimate is not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await openDiary(page);

    await page.getByRole("button", { name: "Add your first meal" }).click();
    const mealDialog = page.getByRole("dialog", { name: "Add a meal" });
    await expect(mealDialog).toBeVisible();
    await expect(mealDialog.getByLabel("What did you eat?")).toBeVisible();
    await expect(mealDialog.getByRole("button", { name: "Estimate" })).toBeEnabled();
    await mealDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(mealDialog).toBeHidden();

    await page.getByRole("button", { name: "Add a supplement" }).click();
    const suppDialog = page.getByRole("dialog", { name: "Add a supplement" });
    await expect(suppDialog).toBeVisible();
    await expect(suppDialog.getByLabel("Product name or label text")).toBeVisible();
    await expect(suppDialog.getByRole("button", { name: "Estimate" })).toBeEnabled();
    await suppDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(suppDialog).toBeHidden();

    await expectHealthy(page, problems);
  });

  test("daily calorie target saves, and under 1,200 kcal shows a warning", async ({ page }) => {
    const problems = watchPage(page);
    await openDiary(page);

    await page.getByRole("button", { name: /^(Set a target \(optional\)|Change target)$/ }).click();
    await page.getByLabel("Daily calorie target (optional)").fill("2000");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("of 2,000 kcal target")).toBeVisible();

    await page.getByRole("button", { name: "Change target" }).click();
    await page.getByLabel("Daily calorie target (optional)").fill("1000");
    await expect(page.getByRole("alert").filter({ hasText: "Under 1,200 kcal a day is very low" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByText("of 2,000 kcal target")).toBeVisible();

    await expectHealthy(page, problems);
  });

  test("previous and next day move the view and back to today returns", async ({ page }) => {
    const problems = watchPage(page);
    await openDiary(page);

    await expect(page.getByRole("button", { name: "Next day" })).toBeDisabled();
    await page.getByRole("button", { name: "Previous day" }).click();
    await expect(page.getByRole("button", { name: "Back to today" })).toBeVisible();
    await expect(page.getByText("· today", { exact: false })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next day" })).toBeEnabled();

    await page.getByRole("button", { name: "Back to today" }).click();
    await expect(page.getByText("· today", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next day" })).toBeDisabled();

    await expectHealthy(page, problems);
  });

  test("delete all needs a second tap and returns the account to the first-run notice", async ({ page }) => {
    const problems = watchPage(page);
    await openDiary(page);

    await page.getByRole("button", { name: "Delete all food diary data" }).click();
    const armed = page.getByRole("button", { name: "Tap again to delete everything" });
    await expect(armed).toBeVisible();
    await armed.click();
    await expect(page.getByText("Before you start", { exact: true })).toBeVisible({ timeout: 20_000 });

    await expectHealthy(page, problems);
  });
});
