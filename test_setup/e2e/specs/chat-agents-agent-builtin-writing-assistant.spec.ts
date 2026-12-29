import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-writing-assistant (the built-in "Writing Assistant" agent).
// No test clicks Start, a starter, or the chat Send control, because each one sends text to a model.
test.describe("/chat/agents?agent=builtin-writing-assistant", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e039");
  });

  test("the page opens with the Writing Assistant agent selected and its description shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    await expect(page.getByRole("button", { name: "Switch agent. Writing Assistant" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Writing Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Polishes messages, rewrites text, drafts posts and suggests names.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the starter prompts as enabled buttons, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    await expect(page.getByRole("heading", { name: "How can Writing Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Make this message more polite" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Write a LinkedIn post about a win" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Suggest names for my project" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Shorten this without losing the point" })).toBeEnabled();
    await expect(page.getByText("No conversation selected")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the start form shows the message, tone and audience fields, and a disabled Start button when empty", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    await expect(page.getByLabel(/^Message or text to refine/)).toBeVisible({ timeout: 20_000 });
    const tone = page.getByLabel(/^Tone/);
    await expect(tone).toHaveValue("");
    await expect(tone.locator("option", { hasText: "Persuasive" })).toHaveCount(1);
    await expect(page.getByLabel(/^Who receives it/)).toBeVisible();
    await expect(page.getByText("More options")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("More options reveals the goal field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    await expect(page.getByText("More options")).toBeVisible({ timeout: 20_000 });
    await page.getByText("More options").click();
    await expect(page.getByLabel(/^What should it achieve/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing a fake draft enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    const message = page.getByLabel(/^Message or text to refine/);
    await expect(message).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await message.fill("Fake draft: Hi Sam, the garden tool is ready on Tuesday.");
    await expect(message).toHaveValue("Fake draft: Hi Sam, the garden tool is ready on Tuesday.");
    await expect(start).toBeEnabled();
    await message.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker lists Writing Assistant and can be searched for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writing-assistant");
    const picker = page.getByRole("button", { name: "Switch agent. Writing Assistant" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Writing Assistant");
    await expect(page.getByRole("button", { name: /Writing Assistant/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText(/No agent matches .*Zzz no such fake agent/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
