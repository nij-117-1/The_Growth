import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-language-helper (the built-in "Language Helper" agent).
// No test clicks Start, Send or a starter prompt, because each one sends text to a model.
test.describe("/chat/agents?agent=builtin-language-helper", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e033");
  });

  test("the page opens with the Language Helper agent selected in the agent picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-helper");
    await expect(page.getByRole("button", { name: "Switch agent. Language Helper" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Translates text, helps you reply to a message, and says things politely for each person.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state for a first chat shows the mode select, the text field and the disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-helper");
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible();
    await expect(mode).toHaveValue("");
    await expect(page.getByRole("option", { name: "Translate a text" })).toHaveCount(1);
    await expect(page.getByRole("option", { name: "Reply to a message" })).toHaveCount(1);
    await expect(page.getByRole("option", { name: "Say it politely" })).toHaveCount(1);
    await expect(page.getByLabel("Text, message or sentence", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText("No conversation selected")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("filling the required text field enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-helper");
    const text = page.getByLabel("Text, message or sentence", { exact: true });
    await expect(text).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await text.fill("Fake sentence: the blue kettle is on the fake table.");
    await expect(text).toHaveValue("Fake sentence: the blue kettle is on the fake table.");
    await expect(start).toBeEnabled();
    await text.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("choosing a mode and typing a tone keeps both values", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-helper");
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await mode.selectOption("Say it politely");
    await expect(mode).toHaveValue("Say it politely");
    const detail = page.getByLabel(/Tone, situation or what you want to say/);
    await detail.fill("Fake tone: friendly, asking a fake landlord about a fake heater.");
    await expect(detail).toHaveValue("Fake tone: friendly, asking a fake landlord about a fake heater.");
    await expectHealthy(page, problems);
  });

  test("the agent picker lists the Language Helper and can be searched for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-language-helper");
    const picker = page.getByRole("button", { name: "Switch agent. Language Helper" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Language Helper");
    await expect(page.getByRole("button", { name: /Language Helper/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText(/No agent matches .Zzz no such fake agent/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the old translator link redirects to this agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/translator");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-language-helper/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Language Helper help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
