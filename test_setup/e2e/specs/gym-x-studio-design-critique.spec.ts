import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTERS = [
  "Critique the home screen of an app you use daily.",
  "Critique a microwave's buttons.",
  "Critique a road sign near you.",
  "Critique a food package.",
  "Critique a form you recently filled in.",
];

test.describe("/gym/x/studio-design-critique", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e134");
  });

  test("the page loads and shows its heading, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-critique");
    await expect(page.getByRole("heading", { level: 1, name: "Design critique" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Design" })).toHaveAttribute("href", "/create/studio/design");
    await expectHealthy(page, problems);
  });

  test("Another task replaces the task with a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-critique");
    const task = page.getByRole("region", { name: "Your task" });
    const before = (await task.locator("p").first().textContent()) ?? "";
    expect(STARTERS).toContain(before);
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = (await task.locator("p").first().textContent()) ?? "";
    expect(STARTERS).toContain(after);
    await expectHealthy(page, problems);
  });

  test("the attempt form enables its buttons only after typing and shows the photo input", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-critique");
    const aiButton = page.getByRole("button", { name: "Get AI feedback" });
    const saveButton = page.getByRole("button", { name: "Save only" });
    await expect(aiButton).toBeDisabled();
    await expect(saveButton).toBeDisabled();
    await expect(page.getByLabel("Photo of your work (optional)")).toBeVisible();
    await page.getByLabel("Your attempt").fill("The button labels are unclear. Change them to plain words.");
    await expect(aiButton).toBeEnabled();
    await expect(saveButton).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saving an attempt shows Saved and lists it under Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-critique");
    const attemptText = "E2E test: the menu hides the search box. Move search to the top.";
    await page.getByLabel("Your attempt").fill(attemptText);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: attemptText }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry.getByText(attemptText, { exact: true })).toBeVisible();
    // Deleting is a two-tap action: the first tap asks for confirmation.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entry).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the AI controls are shown and enabled without being used", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-critique");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByText("“Get AI feedback” sends your task, field and attempt to your AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
