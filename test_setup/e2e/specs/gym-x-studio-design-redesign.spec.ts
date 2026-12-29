import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTERS = [
  "Redesign a TV remote for someone who only wants three things.",
  "Redesign a parking sign so it is clear in five seconds.",
  "Redesign a shared fridge so food is not forgotten.",
  "Redesign a queue at a small clinic.",
  "Redesign a school timetable for a ten-year-old.",
];

test.describe("/gym/x/studio-design-redesign", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e136");
  });

  test("empty state: no saved attempts yet, and no field box for this exercise", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the page loads with its heading, a task from the list, and a back link to Design", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    await expect(page.getByRole("heading", { level: 1, name: "Redesign challenge" })).toBeVisible();
    await expect(page.getByText("Fix something that annoys people.", { exact: false })).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const text = (await task.locator("p").first().textContent()) ?? "";
    expect(STARTERS).toContain(text);
    await expect(page.getByRole("link", { name: "← Design" })).toHaveAttribute("href", "/create/studio/design");
    await expectHealthy(page, problems);
  });

  test("Another task replaces the task with a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    const task = page.getByRole("region", { name: "Your task" });
    const before = (await task.locator("p").first().textContent()) ?? "";
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = (await task.locator("p").first().textContent()) ?? "";
    expect(STARTERS).toContain(after);
    await expectHealthy(page, problems);
  });

  test("the attempt form enables its buttons only after typing, and shows the photo input", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    const aiButton = page.getByRole("button", { name: "Get AI feedback" });
    const saveButton = page.getByRole("button", { name: "Save only" });
    await expect(aiButton).toBeDisabled();
    await expect(saveButton).toBeDisabled();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await page.getByLabel("Your attempt").fill("A remote with three big buttons: power, volume and channel.");
    await expect(aiButton).toBeEnabled();
    await expect(saveButton).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saving an attempt shows Saved, lists it under Past attempts, and it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    const attemptText = "E2E test: a shared fridge with a shelf list taped to the door.";
    await page.getByLabel("Your attempt").fill(attemptText);
    // "Save only" stores the attempt without sending it to the AI model.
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

  test("the AI controls are shown and enabled, and are not used", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-design-redesign");
    // Not clicked: these call the AI model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByText("“Get AI feedback” sends your task, field and attempt to your AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
