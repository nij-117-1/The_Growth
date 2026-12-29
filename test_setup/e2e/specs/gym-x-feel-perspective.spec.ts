import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /gym/x/[id] with id "feel-perspective" (Perspective Switch, a private exercise).
// "Save only" stores a fake attempt locally. "Get AI feedback" and "New AI task" call an AI model,
// so they are only checked for visibility and enabled state, and are never clicked.
const EXERCISE = "/gym/x/feel-perspective";
const FAKE_ATTEMPT = "E2E fake perspective note: I saw a late reply. I felt ignored. What I needed was a quick heads-up.";

test.describe("/gym/x/feel-perspective", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e117");
  });

  test("the exercise page loads with its title, task, attempt box and past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    await expect(page.getByRole("heading", { level: 1, name: "Perspective Switch" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expectHealthy(page, problems);
  });

  test("the task is a retelling prompt written from the other person's view", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).not.toHaveText("");
    await expect(task).toContainText(/\bTell\b/);
    await expect(task).toContainText(/“I”|"I"|using I|as the other person|as your|as that|as him|as her|as them/i);
  });

  test("Another task swaps the task text", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
  });

  test("Save only stays disabled until text is typed, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();

    await attempt.fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details").filter({ hasText: "E2E fake perspective note" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry).toContainText("I felt ignored");

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(aside.locator("details").filter({ hasText: "E2E fake perspective note" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the past attempts panel shows its empty message when nothing is saved", async ({ page }) => {
    await page.goto(EXERCISE);
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The account may already hold attempts from earlier runs, so the empty message is only checked when the list is empty.
    if ((await aside.locator("details").count()) === 0) {
      await expect(aside).toContainText("Nothing saved yet. Your first attempt will appear here.");
    }
  });

  test("AI feedback and new-task controls are shown and enabled once text is typed, but not clicked", async ({ page }) => {
    await page.goto(EXERCISE);
    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    // Not clicked on purpose: both would call the AI model.
  });
});
