import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/feel-trust";
const FIRST_TASK = "A friend asks you to keep secret that they have been thinking about hurting themselves. Write what you would say and who you would tell.";
const SECOND_TASK = "Someone you have just met asks to borrow money. Write your reply and what would make you trust them more over time.";
const NOTE = "Fake note: I would say I cannot keep this secret and I would ask a trusted adult to help.";

test.describe("/gym/x/feel-trust", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e122");
  });

  test("the page loads and shows its heading and first task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Trust dilemmas", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expectHealthy(page, problems);
  });

  test("the empty state shows when nothing is saved yet", async ({ page }) => {
    await page.goto(ROUTE);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });

  test("Another task moves to the next starter task", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
  });

  test("Save only stores a fake attempt, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByLabel("Your attempt");
    await attempt.fill(NOTE);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: "Fake note:" });
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry).toContainText(NOTE);

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details").filter({ hasText: "Fake note:" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI actions are shown and enabled once there is text, but not clicked", async ({ page }) => {
    await page.goto(ROUTE);
    // Calls a model: only checked for visibility and state, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("Fake text for a button-state check.");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
  });
});
