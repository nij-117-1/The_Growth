import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Studio: Drawing and art (studio id "art"). Fake data only. No model call is made:
// "Get AI feedback" and "New AI task" are checked as visible and enabled/disabled, never clicked.
const ROUTE = "/gym/x/studio-art-project";

test.describe("/gym/x/studio-[studio]-project", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e127");
  });

  test("the page loads and shows its heading, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Make a project: Drawing and art" })).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Make this: A still life with three objects and one light.");
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "Drawing and art" })).toHaveAttribute("href", "/create/studio/art");
    await expectHealthy(page, problems);
  });

  test("Another task moves to the next project idea", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("A still life with three objects and one light.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Make this: A self-portrait in only two colours.");
  });

  test("Save only stores an attempt and shows it in Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const note = `Fake test plan ${Date.now()}: a teapot under one lamp.`;
    const attempt = page.getByLabel("Your attempt");
    const save = page.getByRole("button", { name: "Save only" });
    await expect(save).toBeDisabled();
    await attempt.fill(note);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.", { timeout: 15_000 });
    const history = page.getByRole("complementary", { name: "Past attempts" });
    await expect(history.locator("summary", { hasText: note.slice(0, 30) })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Delete asks for a second tap before removing a saved attempt", async ({ page }) => {
    await page.goto(ROUTE);
    const note = `Fake delete check ${Date.now()}: a bowl of pears.`;
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.", { timeout: 15_000 });
    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details", { has: page.locator("summary", { hasText: note.slice(0, 30) }) });
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    const del = entry.getByRole("button", { name: /^Delete$/ });
    await del.click();
    await expect(entry.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entry).toHaveCount(0, { timeout: 15_000 });
  });

  test("AI controls are shown and the photo input accepts only images", async ({ page }) => {
    await page.goto(ROUTE);
    // Not clicked: these send data to the AI model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    const feedback = page.getByRole("button", { name: "Get AI feedback" });
    await expect(feedback).toBeVisible();
    await expect(feedback).toBeDisabled();
    await page.getByLabel("Your attempt").fill("Fake sketch note for a button check.");
    await expect(feedback).toBeEnabled();
    const photo = page.getByLabel("Photo of your work", { exact: false });
    await expect(photo).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
  });

  test("an unknown project id shows the not-found page", async ({ page }) => {
    await page.goto("/gym/x/studio-nosuchstudio-project");
    await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
  });
});
