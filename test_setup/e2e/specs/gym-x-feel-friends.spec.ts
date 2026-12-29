import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Exercise "feel-friends" (Start a friendship): a private, text-only exercise.
// "New AI task" and "Get AI feedback" call the AI model, so they are only checked for
// visibility and enabled state and are never clicked.
const ROUTE = "/gym/x/feel-friends";
const FAKE_LINE = "E2E fake friendship line: hello, I like your umbrella. Do you walk here often?";

test.describe("/gym/x/feel-friends", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e113");
  });

  test("the page loads with its title, blurb and a starter task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Start a friendship" })).toBeVisible();
    await expect(page.getByText("Turn a familiar face into a friend.", { exact: false })).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(task.locator("p").first()).not.toHaveText("");
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text without calling AI", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
  });

  test("the attempt field controls enable only when text is written", async ({ page }) => {
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    await attempt.fill(FAKE_LINE);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    // Get AI feedback and New AI task are not clicked: both send content to the AI model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });

  test("Save only keeps a fake line in past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    // The saved list loads after the page; wait for the requests to finish before counting.
    await page.waitForLoadState("networkidle");
    const fakeEntries = page.getByRole("complementary", { name: "Past attempts" }).locator("details").filter({ hasText: "E2E fake friendship line" });
    // Earlier runs may have left fake entries behind, so compare counts rather than expecting zero.
    const before = await fakeEntries.count();

    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_LINE);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    await expect(fakeEntries).toHaveCount(before + 1);

    const entry = fakeEntries.first();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(fakeEntries).toHaveCount(before);
    await expectHealthy(page, problems);
  });

  test("the empty past-attempts message shows when nothing is saved", async ({ page }) => {
    await page.goto(ROUTE);
    await page.waitForLoadState("networkidle");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    const hasHistory = (await aside.locator("details").count()) > 0;
    test.skip(hasHistory, "this seeded account already has saved attempts, so the first-run message is not shown");
    await expect(aside.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });
});
