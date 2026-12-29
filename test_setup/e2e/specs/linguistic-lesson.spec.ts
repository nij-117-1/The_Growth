import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /linguistic/lesson has no page of its own: it redirects to the Language Tutor agent in Chat.
test.describe("/linguistic/lesson", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e210");
  });

  test("the old lesson address redirects to Chat with the Language Tutor agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/lesson");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-tutor/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Tutor help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Lessons, translation, idioms and roleplay in the language you are learning.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the lesson start form offers an optional topic and the CEFR level, with A2 as the default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/lesson");
    const level = page.getByLabel("Your level");
    await expect(level).toBeVisible({ timeout: 20_000 });
    await expect(level).toHaveValue("A2");
    for (const option of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
      await expect(level.locator("option", { hasText: option })).toHaveCount(1);
    }
    await expect(page.getByLabel("Topic for today (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a fake topic and level can be typed in, and Start is enabled without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/lesson");
    const topic = page.getByLabel("Topic for today (optional)");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await topic.fill("Fake test topic: asking for directions");
    await expect(topic).toHaveValue("Fake test topic: asking for directions");
    await page.getByLabel("Your level").selectOption("B1");
    await expect(page.getByLabel("Your level")).toHaveValue("B1");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent switcher with a fake search shows the no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/lesson");
    const switcher = page.getByRole("button", { name: /Switch agent\. Language Tutor/ }).first();
    await expect(switcher).toBeVisible({ timeout: 20_000 });
    await switcher.click();
    const search = page.getByLabel("Search agents", { exact: true });
    await expect(search).toBeVisible({ timeout: 10_000 });
    await search.fill("Zzqx Fake Agent");
    // The picker renders curly quotes and a full stop (agent-picker.tsx: No agent matches &ldquo;…&rdquo;.)
    await expect(page.getByText("No agent matches \u201CZzqx Fake Agent\u201D.", { exact: true })).toBeVisible({ timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("the empty state shows the starters, the form and the free-text composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/lesson");
    await expect(page.getByRole("heading", { name: "How can Language Tutor help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Give me a short lesson", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Teach me a useful idiom", exact: true })).toBeVisible();
    await expect(page.getByLabel("Topic for today (optional)")).toBeVisible();
    await expect(page.getByLabel("Your level")).toBeVisible();
    await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
