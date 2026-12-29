import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only, fake poem text only.
// Never clicked: "Get AI feedback" and "New AI task" (both call an AI model).
// Exercised: "Another task" (local starter rotation) and "Save only" (saves text, no model).

const ROUTE = "/gym/x/studio-writing-poetry";
const STARTER_1 = "Write a haiku about the first cup of the day.";
const STARTER_2 = "Write six lines about rain without using the word rain.";

test.describe("/gym/x/studio-writing-poetry", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e158");
  });

  test("the page loads with its heading, blurb and a link back to Writing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Poetry workshop", exact: true })).toBeVisible();
    await expect(page.getByText("Write a short poem and sharpen it.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Writing" })).toHaveAttribute("href", "/create/studio/writing");
    await expectHealthy(page, problems);
  });

  test("the first poem task is shown, and Another task moves to a different one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const taskSection = page.getByRole("region", { name: "Your task" });
    await expect(taskSection.getByText(STARTER_1, { exact: true })).toBeVisible();
    await taskSection.getByRole("button", { name: "Another task" }).click();
    await expect(taskSection.getByText(STARTER_2, { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the text box is empty and Save only stays off until a poem is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("Steam lifts over mugs");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the AI buttons are shown and enabled, without being used", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await page.getByLabel("Your attempt").fill("Steam lifts over mugs");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Save only keeps a poem in Past attempts, and Delete removes it after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const marker = `Fake poem ${Date.now()}`;
    const poem = `${marker}\nrain on the tin roof`;

    await page.getByLabel("Your attempt").fill(poem);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details").filter({ hasText: marker });
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry.getByText("rain on the tin roof", { exact: false })).toBeVisible();

    const remove = entry.getByRole("button", { name: /^Delete$/ });
    await remove.click();
    await expect(entry.getByRole("button", { name: /^Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(history.locator("details").filter({ hasText: marker })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
