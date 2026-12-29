import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/studio-art-style", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e130");
  });

  test("the page loads and shows the Style explorer exercise", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-art-style");
    await expect(page.getByRole("heading", { name: "Style explorer", level: 1 })).toBeVisible();
    await expect(page.getByText("Draw one subject in a new style.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: /Drawing and art/ })).toHaveAttribute("href", "/create/studio/art");
    await expectHealthy(page, problems);
  });

  test("shows the first starter task and 'Another task' moves to the next one", async ({ page }) => {
    await page.goto("/gym/x/studio-art-style");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task.getByText("Draw a tree as a flat paper cut-out: simple shapes, few colours.")).toBeVisible();
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task.getByText("Draw a teapot in the cubist way: two views at once.")).toBeVisible();
  });

  test("the first-run state shows the empty past-attempts message and no 'Your field' question", async ({ page }) => {
    await page.goto("/gym/x/studio-art-style");
    await page.waitForLoadState("networkidle");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    await expect(past.locator("details")).toHaveCount(0);
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByText("Your field", { exact: true })).toHaveCount(0);
  });

  test("a fake attempt can be saved with 'Save only' and then appears in Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-art-style");
    const attempt = `Cut-out tree in green paper, run ${Date.now()}.`;
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet.")).toHaveCount(0);
    const entry = past.locator("details", { hasText: attempt });
    await expect(entry.locator("summary")).toBeVisible();
    await expectHealthy(page, problems);
    // Clean up the fake attempt so the first-run test stays true on the next run.
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });

  test("a saved attempt can be deleted after a second tap to confirm", async ({ page }) => {
    await page.goto("/gym/x/studio-art-style");
    const attempt = "Ink wash shoe with few strokes and lots of space.";
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details", { hasText: "Ink wash shoe" });
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details", { hasText: "Ink wash shoe" })).toHaveCount(0);
  });

  test("the photo upload is offered as optional and the AI controls are shown but not used", async ({ page }) => {
    await page.goto("/gym/x/studio-art-style");
    await expect(page.getByLabel(/Photo of your work \(optional\)/)).toBeVisible();
    // Not exercised: these call an AI model. Only checked as visible; the feedback button is disabled until there is text.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeDisabled();
  });
});
