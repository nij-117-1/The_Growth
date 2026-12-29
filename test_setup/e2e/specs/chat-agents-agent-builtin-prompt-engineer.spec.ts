import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-prompt-engineer (the built-in "Prompt Engineer" agent).
// No test clicks Start, a starter prompt or Send, because each one sends text to a model.
test.describe("/chat/agents?agent=builtin-prompt-engineer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e035");
  });

  test("the page opens with the Prompt Engineer agent selected in the agent picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    await expect(page.getByRole("button", { name: "Switch agent. Prompt Engineer" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Prompt Engineer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Writes and improves prompts for AI models.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the mode and scenario fields and a Start button that is disabled while blank", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    await expect(page.getByRole("heading", { name: "How can Prompt Engineer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel(/What do you need\?/)).toBeVisible();
    await expect(page.getByLabel(/What should the AI do\?/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText("Fill in a field to start.")).toBeVisible();
    await expect(page.getByText("What you enter is sent to the AI model.")).toBeVisible();
    await expect(page.getByText("No conversation selected")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the mode dropdown offers writing a new prompt or improving one, and accepts a choice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode.locator("option", { hasText: "Write a new prompt" })).toHaveCount(1);
    await expect(mode.locator("option", { hasText: "Improve my prompt" })).toHaveCount(1);
    await mode.selectOption("Improve my prompt");
    await expect(mode).toHaveValue("Improve my prompt");
    await expectHealthy(page, problems);
  });

  test("typing a fake scenario enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    const scenario = page.getByLabel(/What should the AI do\?/);
    await expect(scenario).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await scenario.fill("Fake scenario: act as a support agent for a fake bike shop");
    await expect(scenario).toHaveValue("Fake scenario: act as a support agent for a fake bike shop");
    await expect(start).toBeEnabled();
    await scenario.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the background field keeps fake text, and the More options section reveals the dos and don'ts field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    const background = page.getByLabel(/Background and audience/);
    await expect(background).toBeVisible({ timeout: 20_000 });
    await background.fill("Fake audience: weekend hikers in an invented town");
    await expect(background).toHaveValue("Fake audience: weekend hikers in an invented town");
    await page.getByText("More options").click();
    await expect(page.getByLabel(/Dos and don'ts/)).toBeVisible();
    await expect(page.getByLabel(/Your rough prompt/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent picker lists the Prompt Engineer and can be searched for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-prompt-engineer");
    const picker = page.getByRole("button", { name: "Switch agent. Prompt Engineer" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Prompt Engineer");
    await expect(page.getByRole("button", { name: /Prompt Engineer/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText(/No agent matches/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
