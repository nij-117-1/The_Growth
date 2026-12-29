import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only, with invented cooking text. Never clicks "New AI task" or "Get AI feedback":
// both send a prompt to an AI model. Their visible and enabled state is checked instead.

test.describe("/gym/x/studio-making-cooking", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e137");
  });

  test("the page loads and shows the Cooking heading and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-cooking");
    await expect(page.getByRole("heading", { level: 1, name: "Cooking" })).toBeVisible();
    await expect(page.getByText("About 30 minutes.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows a cooking task, food safety note and a link to the recipe finder", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-cooking");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(task).toContainText(/\S/);
    await expect(page.getByText("The AI cannot taste your food", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Find a recipe" })).toHaveAttribute("href", "/personal/recipe-finder");
    await expectHealthy(page, problems);
  });

  test("Another task changes the task text to a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-cooking");
    const task = page.getByRole("region", { name: "Your task" });
    const before = await task.locator("p").first().textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before ?? "", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("an attempt can be saved without AI, then appears in past attempts and is deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-cooking");
    const note = `Fake test eggs ${Date.now()}: soft and buttery on low heat.`;
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const saveOnly = page.getByRole("button", { name: "Save only" });

    await expect(saveOnly).toBeDisabled();
    await attempt.fill(note);
    await expect(saveOnly).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await saveOnly.click();

    await expect(page.getByRole("status")).toHaveText("Saved.", { timeout: 15_000 });
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: note.slice(0, 30) }).first();
    await expect(entry.locator("summary")).toBeVisible({ timeout: 10_000 });
    await entry.locator("summary").click();
    await expect(entry.getByText(note, { exact: true })).toBeVisible();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(past.getByText(note, { exact: false })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("New AI task and Get AI feedback are shown but not clicked (they call an AI model)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-cooking");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await page.getByRole("textbox", { name: "Your attempt" }).fill("Fake soup from three made-up ingredients.");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
