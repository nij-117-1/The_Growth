import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/agents?agent=builtin-story-time", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e037");
  });

  test("the page loads with the Story Time agent selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-story-time");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("A short story at your level, using the words you saved, with a quiz.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Switch agent\. Story Time/ }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form offers a setting select that starts at Choose and lists Any place and the places", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-story-time");
    const setting = page.getByLabel("Where is the story set?");
    await expect(setting).toBeVisible({ timeout: 20_000 });
    await expect(setting).toHaveValue("");
    await expect(setting.locator("option", { hasText: "Choose" })).toHaveCount(1);
    await expect(setting.locator("option", { hasText: "Any place" })).toHaveCount(1);
    for (const place of ["Meeting people", "At home", "Street and directions", "Bus and train"]) {
      await expect(setting.locator("option", { hasText: place })).toHaveCount(1);
    }
    await expectHealthy(page, problems);
  });

  test("a fake place can be chosen and Start becomes enabled, without clicking Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-story-time");
    const setting = page.getByLabel("Where is the story set?");
    await expect(setting).toBeVisible({ timeout: 20_000 });
    await setting.selectOption("At home");
    await expect(setting).toHaveValue("At home");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the starter suggestions are shown but not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-story-time");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Write a story about a market").first()).toBeVisible();
    await expect(page.getByText("Use my saved words in a story").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the form and the free-text composer, since no field is required", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-story-time");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Message", { exact: true })).toHaveCount(1);
    await expect(page.getByLabel("Where is the story set?")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
