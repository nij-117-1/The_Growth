import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTER_1 = "Sell a completely ordinary rock for one minute.";
const STARTER_2 = "Tell a story where every sentence starts with the next letter.";
const ATTEMPT = "I said yes, and the rock became my grandmother.";

test.describe("/gym/x/studio-performance-improv", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e147");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-improv");
    await expect(page.getByRole("heading", { level: 1, name: "Improv" })).toBeVisible();
    await expect(page.getByText("Make it up and keep it going.", { exact: false })).toBeVisible();
    const back = page.getByRole("link", { name: "← Performance" });
    await expect(back).toHaveAttribute("href", "/create/studio/performance");
    await expectHealthy(page, problems);
  });

  test("the first ready-made task is shown and Another task moves to the next one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-improv");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(STARTER_1);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(STARTER_2);
    await expectHealthy(page, problems);
  });

  test("the attempt box is text only, and the model buttons are shown but not used", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-improv");
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByText("Photo of your work")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    const save = page.getByRole("button", { name: "Save only" });
    const feedback = page.getByRole("button", { name: "Get AI feedback" });
    await expect(save).toBeVisible();
    await expect(feedback).toBeVisible();
    await expect(save).toBeDisabled();
    await expect(feedback).toBeDisabled();
    await page.getByLabel("Your attempt").fill(ATTEMPT);
    await expect(save).toBeEnabled();
    await expect(feedback).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a saved attempt appears in Past attempts and can be deleted after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-improv");
    await page.getByLabel("Your attempt").fill(ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details").filter({ hasText: ATTEMPT.slice(0, 30) });
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry).toContainText(ATTEMPT);
    const remove = entry.getByRole("button", { name: "Delete" });
    await remove.click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entry).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the empty state says nothing is saved when there are no attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-improv");
    const history = page.getByRole("complementary", { name: "Past attempts" });
    await expect(history.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    const details = history.locator("details");
    if ((await details.count()) === 0) {
      await expect(history.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
