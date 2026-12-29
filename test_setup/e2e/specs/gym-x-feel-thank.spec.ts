import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /gym/x/[id] with id "feel-thank" (Say thank you properly, a private exercise).
// "Save only" stores a fake attempt locally. "Get AI feedback" and "New AI task" call an AI model,
// so they are only checked for visibility and enabled state, and are never clicked.
const EXERCISE = "/gym/x/feel-thank";
const FAKE_ATTEMPT = "E2E fake thanks: Thank you for covering my shift on Tuesday. It meant I could get to my appointment.";

test.describe("/gym/x/feel-thank", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e121");
  });

  test("the exercise page loads with its title, task and controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    await expect(page.getByRole("heading", { level: 1, name: "Say thank you properly" })).toBeVisible();
    await expect(page.getByText("Name what someone did and why it mattered.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task shows a starter thank-you prompt", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).not.toHaveText("");
    await expect(task).toContainText(/thank|kind|helped|listened|looked after|stayed late|did|write/i);
  });

  test("Another task swaps the task text", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = (await task.textContent()) ?? "";
    // The starter pool is random, so retry the click until a different prompt is shown.
    await expect(async () => {
      await page.getByRole("button", { name: "Another task" }).click();
      await expect(task).not.toHaveText(before, { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
  });

  test("Save only stays disabled until text is typed, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();

    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details").filter({ hasText: "E2E fake thanks" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(aside.locator("details").filter({ hasText: "E2E fake thanks" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI feedback and new-task controls are shown and enabled once text is typed, but not clicked", async ({ page }) => {
    await page.goto(EXERCISE);
    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    // Not clicked on purpose: both would call the AI model.
  });

  test("an unknown exercise id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/e2e-no-such-exercise");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
