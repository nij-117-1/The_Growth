import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/agents?agent=builtin-language-tutor", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e034");
  });

  test("the page loads with the Language Tutor agent selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-tutor");
    await expect(page.getByRole("heading", { name: "How can Language Tutor help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Lessons, translation, idioms and roleplay in the language you are learning.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Switch agent\. Language Tutor/ }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form offers an optional topic and the CEFR level, with A2 as the default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-tutor");
    const level = page.getByLabel("Your level");
    await expect(level).toBeVisible({ timeout: 20_000 });
    await expect(level).toHaveValue("A2");
    for (const option of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
      await expect(level.locator("option", { hasText: option })).toHaveCount(1);
    }
    await expect(page.getByLabel("Topic for today (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a fake topic and a level can be filled in and Start becomes enabled, without clicking Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-tutor");
    const topic = page.getByLabel("Topic for today (optional)");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await topic.fill("Fake test topic: ordering coffee");
    await expect(topic).toHaveValue("Fake test topic: ordering coffee");
    await page.getByLabel("Your level").selectOption("B1");
    await expect(page.getByLabel("Your level")).toHaveValue("B1");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the starters, the form and the free-text composer, since no field is required", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-tutor");
    await expect(page.getByRole("heading", { name: "How can Language Tutor help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Give me a short lesson", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Teach me a useful idiom", exact: true })).toBeVisible();
    await expect(page.getByLabel("Topic for today (optional)")).toBeVisible();
    await expect(page.getByLabel("Your level")).toBeVisible();
    await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
