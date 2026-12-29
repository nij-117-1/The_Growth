import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/story", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e223");
  });

  test("the old story address redirects to Chat with the Story Time agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/story");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-story-time/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("A short story at your level, using the words you saved, with a quiz.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setting picker starts at Choose and lists Any place and the places", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/story");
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
    await page.goto("/linguistic/story");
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
    await page.goto("/linguistic/story");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Write a story about a market").first()).toBeVisible();
    await expect(page.getByText("A story at my level").first()).toBeVisible();
    await expect(page.getByText("Use my saved words in a story").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent switcher search with a fake query shows the no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/story");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    // Desktop popover: the switcher is the button labelled "Switch agent. Story Time".
    const switcher = page.getByRole("button", { name: /Switch agent\. Story Time/ }).last();
    await expect(switcher).toBeVisible({ timeout: 20_000 });
    await switcher.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible({ timeout: 10_000 });
    await search.fill("zqxfakeagent");
    // The agent picker uses curly quotes (U+201C and U+201D) around the query.
    await expect(page.getByText("No agent matches \u201Czqxfakeagent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the form and the free-text composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/story");
    await expect(page.getByRole("heading", { name: "How can Story Time help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Message", { exact: true })).toHaveCount(1);
    await expect(page.getByLabel("Where is the story set?")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
