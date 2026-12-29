import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/culture", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e202");
  });

  test("the old culture address redirects to Chat with the Language Explorer agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/culture");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-explorer/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Culture guides, word families, poems from a word, and idioms with a dialogue, in the language you are learning.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the mode picker offers Culture guide and nothing is chosen by default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/culture");
    const mode = page.getByLabel("What do you need?");
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode).toHaveValue("");
    await expect(mode.locator("option", { hasText: "Culture guide" })).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("a fake place and style can be typed in, and Start is enabled without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/culture");
    await expect(page.getByLabel("What do you need?")).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("What do you need?").selectOption("Culture guide");
    await expect(page.getByLabel("What do you need?")).toHaveValue("Culture guide");
    await page.getByLabel(/Place, occasion, word or theme/).fill("Lumen Harbour market");
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toHaveValue("Lumen Harbour market");
    await page.getByLabel(/Style, mood or your own request/).fill("Friendly, fake test note");
    await expect(page.getByLabel(/Style, mood or your own request/)).toHaveValue("Friendly, fake test note");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the form and no free-text chat composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/culture");
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Message", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent switcher with a fake search shows the no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/culture");
    const switcher = page.getByRole("button", { name: /Switch agent\. Language Explorer/ }).first();
    await expect(switcher).toBeVisible({ timeout: 20_000 });
    // Retry the open click until the picker reports itself expanded (the page may not be interactive yet).
    await expect(async () => {
      await switcher.click();
      await expect(switcher).toHaveAttribute("aria-expanded", "true", { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    const search = page.getByLabel("Search agents", { exact: true });
    await expect(search).toBeVisible({ timeout: 10_000 });
    await search.fill("Zzqx Fake Agent");
    await expect(page.getByText("No agent matches “Zzqx Fake Agent”.", { exact: true })).toBeVisible({ timeout: 10_000 });
    await expectHealthy(page, problems);
  });
});
