import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/studio-design-layout is the dynamic exercise page (gym/x/[id]) showing "Layout and type trainer".
// "Get AI feedback" and "New AI task" call an AI model: they are only checked for visibility and state, never clicked.
const ROUTE = "/gym/x/studio-design-layout";
const FAKE_NOTE = "E2E fake note: Lay out a village quiz night flyer with a large title and three rounds.";

test.describe("/gym/x/studio-design-layout", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e135");
  });

  test("the page loads with its title, blurb, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Layout and type trainer" })).toBeVisible();
    await expect(page.getByText("Arrange words so they read well.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).not.toHaveText("");
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
    await expectHealthy(page, problems);
  });

  test("the attempt box and optional photo input are shown, and no field is asked for", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toBeVisible();
    await expect(page.getByLabel("Photo of your work (optional)")).toBeVisible();
    await expect(page.getByLabel("Photo of your work (optional)")).toHaveAttribute("accept", /image\/jpeg/);
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Save only is disabled when empty, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const save = page.getByRole("button", { name: "Save only" });

    await attempt.fill("");
    await expect(save).toBeDisabled();

    await attempt.fill(FAKE_NOTE);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const fakeNotes = page.locator("aside details").filter({ hasText: "E2E fake note" });
    await expect.poll(() => fakeNotes.count(), { timeout: 10_000 }).toBeGreaterThan(0);

    // Delete every fake note on the account (earlier runs may have left some), so the test cleans up after itself.
    while ((await fakeNotes.count()) > 0) {
      const first = fakeNotes.first();
      await first.locator("summary").click();
      const before = await fakeNotes.count();
      await first.getByRole("button", { name: "Delete" }).click();
      await first.getByRole("button", { name: /Tap again to delete/ }).click();
      await expect.poll(() => fakeNotes.count(), { timeout: 10_000 }).toBeLessThan(before);
    }
    await expectHealthy(page, problems);
  });

  test("AI buttons are shown and enabled only when there is an attempt, and are not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const feedback = page.getByRole("button", { name: "Get AI feedback" });

    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await attempt.fill("");
    await expect(feedback).toBeDisabled();
    await attempt.fill("E2E fake attempt: a poster with one bold headline.");
    await expect(feedback).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
