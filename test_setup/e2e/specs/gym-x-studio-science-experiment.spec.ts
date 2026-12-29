import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-science-experiment";
const USER = "e2e153";

test.describe("/gym/x/studio-science-experiment", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, USER);
  });

  test("the page loads and shows the Experiment designer heading, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Experiment designer" })).toBeVisible();
    await expect(page.getByText("Plan a fair and safe test.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text for a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).toBeVisible();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("the attempt box gates the feedback buttons, then Save only stores a fake attempt", async ({ page }) => {
    const problems = watchPage(page);
    const attempt = "Fake attempt: sugar dissolves faster in warm water, tested with two cups of tap water.";
    await page.goto(ROUTE);
    const attemptBox = page.getByLabel("Your attempt");
    const saveOnly = page.getByRole("button", { name: "Save only" });
    const aiFeedback = page.getByRole("button", { name: "Get AI feedback" });

    await expect(attemptBox).toBeVisible();
    await expect(saveOnly).toBeDisabled();
    await expect(aiFeedback).toBeDisabled();

    await attemptBox.fill(attempt);
    await expect(saveOnly).toBeEnabled();
    await expect(aiFeedback).toBeEnabled();

    // Only "Save only" is clicked. "Get AI feedback" calls a model, so it is checked but not clicked.
    await saveOnly.click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible({ timeout: 15_000 });
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.locator("details", { hasText: "Fake attempt: sugar dissolves" })).toHaveCount(1, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("a saved attempt can be deleted after a second confirming tap", async ({ page }) => {
    const problems = watchPage(page);
    const attempt = "Fake attempt to delete: paper towel test with three fake brands.";
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only" }).click();

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details", { hasText: "Fake attempt to delete" });
    await expect(entry).toHaveCount(1, { timeout: 15_000 });
    await entry.locator("summary").click();

    await entry.getByRole("button", { name: "Delete" }).click();
    await expect(entry.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(aside.locator("details", { hasText: "Fake attempt to delete" })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("the Past attempts panel shows the empty message or saved attempts", async ({ page }) => {
    // The account may already hold attempts from earlier tests, so only one of the two states is asserted.
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    const empty = aside.getByText("Nothing saved yet. Your first attempt will appear here.");
    const saved = aside.locator("details");
    await expect(empty.or(saved.first())).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
