import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /linguistic/politeness. This page has no UI of its own: it redirects to
// /chat/agents?agent=builtin-language-helper, where the "Language Helper" agent handles politeness.
// No test clicks Start, Send or a starter prompt, because each one sends text to a model.
test.describe("/linguistic/politeness", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e215");
  });

  test("the old politeness link redirects to the Language Helper agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/politeness");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-helper/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Switch agent. Language Helper" }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the Language Helper heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/politeness");
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    await expect(
      page.getByText("Translates text, helps you reply to a message, and says things politely for each person."),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run state offers the 'Say it politely' mode, and Start is enabled once the required text is filled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/politeness");
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("option", { name: "Say it politely" })).toHaveCount(1);
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    const text = page.getByLabel("Text, message or sentence", { exact: true });
    await text.fill("Fake note: could you fake-move my fake bike, please?");
    await expect(start).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("searching the agent picker for a missing agent shows the no-match message with curly quotes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/politeness");
    const picker = page.getByRole("button", { name: "Switch agent. Language Helper" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz fake politeness agent");
    await expect(page.getByText("No agent matches \u201CZzz fake politeness agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
