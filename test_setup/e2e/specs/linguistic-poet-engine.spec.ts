import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /linguistic/poet-engine has no page of its own: it redirects to the Language Explorer agent in Chat,
// where the "Poem from a word" mode lives.
test.describe("/linguistic/poet-engine", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e214");
  });

  test("the old poet-engine address redirects to Chat with the Language Explorer agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/poet-engine");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-explorer/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Culture guides, word families, poems from a word, and idioms with a dialogue, in the language you are learning.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form offers the Poem from a word mode, with no mode chosen by default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/poet-engine");
    const mode = page.getByLabel("What do you need?");
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode).toHaveValue("");
    await expect(mode.locator("option", { hasText: "Poem from a word" })).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("a fake word and style can be typed in for a poem, and Start is enabled without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/poet-engine");
    await expect(page.getByLabel("What do you need?")).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("What do you need?").selectOption("Poem from a word");
    await expect(page.getByLabel("What do you need?")).toHaveValue("Poem from a word");
    await page.getByLabel(/Place, occasion, word or theme/).fill("Fake word Moonlake");
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toHaveValue("Fake word Moonlake");
    await page.getByLabel(/Style, mood or your own request/).fill("Haiku, fake test note");
    await expect(page.getByLabel(/Style, mood or your own request/)).toHaveValue("Haiku, fake test note");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent switcher with a fake search shows the no-match message in curly quotes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/poet-engine");
    const switcher = page.getByRole("button", { name: /Switch agent\. Language Explorer/ }).first();
    await expect(switcher).toBeVisible({ timeout: 20_000 });
    await switcher.click();
    const search = page.getByLabel("Search agents", { exact: true });
    await expect(search).toBeVisible({ timeout: 10_000 });
    await search.fill("Zzqx Fake Poet");
    // agent-picker.tsx renders the query with curly quotes (&ldquo; / &rdquo;).
    await expect(page.getByText("No agent matches \u201CZzqx Fake Poet\u201D.")).toBeVisible({ timeout: 10_000 });
    await expectHealthy(page, problems);
  });
});
