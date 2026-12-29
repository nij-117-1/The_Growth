import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /gym/x/studio-making-fashion (ExerciseRunner). Fake data only.
// "Get AI feedback" and "New AI task" call a model, so they are checked for visibility only, never clicked.
test.describe("/gym/x/studio-making-fashion", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e139");
  });

  test("the page loads and shows the Fashion heading and a starter task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-fashion");
    await expect(page.getByRole("heading", { level: 1, name: "Fashion" })).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByText("Style one shirt three ways.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps to a different starter task", async ({ page }) => {
    await page.goto("/gym/x/studio-making-fashion");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Style one shirt three ways.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Design a jacket with five useful pockets.");
  });

  test("the text and photo inputs are shown, and submit is disabled while empty", async ({ page }) => {
    await page.goto("/gym/x/studio-making-fashion");
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    // Present and enabled, but never clicked: it sends the attempt to a model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });

  test("saving a fashion attempt shows it in Past attempts, then it can be deleted", async ({ page }) => {
    const note = `Fashion test sketch ${Date.now()}`;
    await page.goto("/gym/x/studio-making-fashion");
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = page.locator("aside summary").filter({ hasText: note });
    await expect(entry).toBeVisible();
    await entry.click();
    const remove = page.getByRole("button", { name: "Delete" }).first();
    await remove.click();
    await page.getByRole("button", { name: /Tap again to delete/ }).first().click();
    await expect(page.locator("aside summary").filter({ hasText: note })).toHaveCount(0);
  });

  test("with no saved attempts the Past attempts panel shows its empty message", async ({ page }) => {
    await page.goto("/gym/x/studio-making-fashion");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside).toBeVisible();
    // Clear any leftover attempts from earlier runs (two taps each: arm, then delete).
    for (let guard = 0; guard < 50; guard++) {
      const closed = aside.locator("details:not([open]) > summary");
      if (await closed.count()) {
        await closed.first().click();
        continue;
      }
      const armed = aside.getByRole("button", { name: /Tap again to delete/ });
      if (await armed.count()) {
        await armed.first().click();
        continue;
      }
      const del = aside.getByRole("button", { name: "Delete" });
      if (!(await del.count())) break;
      await del.first().click();
    }
    await expect(aside.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });
});
