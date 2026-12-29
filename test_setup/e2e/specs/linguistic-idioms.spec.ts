import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/idioms", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e204");
  });

  test("the old idioms address redirects to the Language Explorer agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/idioms");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-explorer/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the start form lists Idiom as a mode", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/idioms");
    const mode = page.getByLabel("What do you need?");
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode.locator("option", { hasText: "Idiom" })).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("choosing Idiom and filling in fake details enables Start, without clicking Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/idioms");
    const mode = page.getByLabel("What do you need?");
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await mode.selectOption("Idiom");
    await expect(mode).toHaveValue("Idiom");
    await page.getByLabel(/Place, occasion, word or theme/).fill("Fake Lantern Quay");
    await expect(page.getByLabel(/Place, occasion, word or theme/)).toHaveValue("Fake Lantern Quay");
    await page.getByLabel(/Style, mood or your own request/).fill("Fake business context note");
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker shows a no-match message for a search with no results", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/idioms");
    await expect(page.getByRole("heading", { name: "How can Language Explorer help?" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Switch agent\. Language Explorer/ }).first().click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("zzqx no such agent");
    // The picker wraps the query in curly quotes (“ ”), as in agent-picker.tsx.
    await expect(page.getByText("No agent matches \u201Czzqx no such agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
