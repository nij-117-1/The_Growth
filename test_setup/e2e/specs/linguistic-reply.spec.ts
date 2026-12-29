import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /linguistic/reply has no screen of its own. It redirects to the built-in "Language Helper" agent
// in Chat, where the "Reply to a message" mode lives. No test clicks Start, Send or a starter prompt,
// because each one sends text to a model.
test.describe("/linguistic/reply", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e216");
  });

  test("redirects to the Language Helper agent in Chat and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/reply");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-helper/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the empty state offers the Reply to a message mode, an empty text field and a disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/reply");
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible();
    await expect(mode).toHaveValue("");
    await expect(page.getByRole("option", { name: "Reply to a message" })).toHaveCount(1);
    await expect(page.getByLabel("Text, message or sentence", { exact: true })).toHaveValue("");
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("choosing Reply to a message and entering a fake message keeps both values and enables Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/reply");
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await mode.selectOption("Reply to a message");
    await expect(mode).toHaveValue("Reply to a message");
    const message = page.getByLabel("Text, message or sentence", { exact: true });
    const fakeMessage = "Fake message: can you bring the blue folder to the fake office on Monday?";
    await message.fill(fakeMessage);
    await expect(message).toHaveValue(fakeMessage);
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker says No agent matches with curly quotes for a search with no result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/reply");
    const picker = page.getByRole("button", { name: "Switch agent. Language Helper" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz fake reply agent");
    await expect(page.getByText("No agent matches \u201CZzz fake reply agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
