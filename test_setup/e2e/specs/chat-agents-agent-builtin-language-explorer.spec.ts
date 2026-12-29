import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/agents?agent=builtin-language-explorer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e032");
  });

  test("the page loads with the Language Explorer agent selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-explorer");
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Culture guides, word families, poems from a word, and idioms with a dialogue, in the language you are learning.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Switch agent\. Language Explorer/ }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form offers the four modes, with no mode chosen until the learner picks one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-explorer");
    const mode = page.getByLabel("What do you need?");
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode).toHaveValue("");
    await expect(mode.locator("option", { hasText: "Choose…" })).toHaveCount(1);
    for (const option of ["Culture guide", "Word family", "Poem from a word", "Idiom"]) {
      await expect(mode.locator("option", { hasText: option })).toHaveCount(1);
    }
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toBeVisible();
    await expect(page.getByLabel(/Style, mood or your own request/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the fake word and mood can be filled in and Start becomes enabled, without clicking Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-explorer");
    await expect(page.getByLabel("What do you need?")).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("What do you need?").selectOption("Word family");
    await expect(page.getByLabel("What do you need?")).toHaveValue("Word family");
    await page.getByLabel(/Place, occasion, word or theme/).fill("Lumen Harbour");
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toHaveValue("Lumen Harbour");
    await page.getByLabel(/Style, mood or your own request/).fill("Calm mood, fake test note");
    await expect(page.getByLabel(/Style, mood or your own request/)).toHaveValue("Calm mood, fake test note");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the form instead of the free-text chat composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-explorer");
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Message", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
