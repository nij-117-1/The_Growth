import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /linguistic/translator. This page only redirects to
// /chat/agents?agent=builtin-language-helper (the "Language Helper" agent in Chat).
// No test clicks Start, Send or a starter prompt, because each one sends text to a model.
test.describe("/linguistic/translator", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e225");
  });

  test("the old translator link redirects to the Language Helper agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-helper/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the agent name in the header and its description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    await expect(page.getByRole("button", { name: "Switch agent. Language Helper" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Translates text, helps you reply to a message, and says things politely for each person.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run state shows the mode select and a disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible();
    await expect(mode).toHaveValue("");
    await expect(page.getByRole("option", { name: "Translate a text" })).toHaveCount(1);
    await expect(page.getByLabel("Text, message or sentence", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("filling the text field enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    const text = page.getByLabel("Text, message or sentence", { exact: true });
    await expect(text).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await text.fill("Fake sentence: the green lamp is on the fake shelf.");
    await expect(start).toBeEnabled();
    await text.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker can be searched, and a search with no match shows the empty message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    const picker = page.getByRole("button", { name: "Switch agent. Language Helper" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz no such fake agent");
    // The chat agent picker uses curly quotes around the query (&ldquo; &rdquo;).
    await expect(page.getByText("No agent matches \u201CZzz no such fake agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
