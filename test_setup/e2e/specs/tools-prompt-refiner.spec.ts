import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/prompt-refiner has no page of its own: it redirects to the Prompt Engineer agent in Chat.
// No test clicks Start, Send or any starter prompt, because those send text to a model.
const TARGET = "/chat/agents?agent=builtin-prompt-engineer";

test.describe("/tools/prompt-refiner", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e344");
  });

  test("the old route redirects to the Prompt Engineer agent and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/prompt-refiner");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-prompt-engineer/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Switch agent. Prompt Engineer" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Prompt Engineer help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the empty state shows the mode and scenario fields, with Start disabled while blank", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(TARGET);
    await expect(page.getByRole("heading", { name: "How can Prompt Engineer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel(/What do you need\?/)).toBeVisible();
    await expect(page.getByLabel(/What should the AI do\?/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText("Fill in a field to start.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the mode dropdown offers Write a new prompt and Improve my prompt, and accepts a choice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(TARGET);
    const mode = page.getByLabel(/What do you need\?/);
    await expect(mode).toBeVisible({ timeout: 20_000 });
    await expect(mode.locator("option", { hasText: "Write a new prompt" })).toHaveCount(1);
    await expect(mode.locator("option", { hasText: "Improve my prompt" })).toHaveCount(1);
    await mode.selectOption("Improve my prompt");
    await expect(mode).toHaveValue("Improve my prompt");
    await expectHealthy(page, problems);
  });

  test("the Improve my prompt mode shows the rough prompt field, and it keeps fake text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(TARGET);
    await expect(page.getByLabel(/What do you need\?/)).toBeVisible({ timeout: 20_000 });
    await page.getByLabel(/What do you need\?/).selectOption("Improve my prompt");
    await page.getByText("More options").click();
    const rough = page.getByLabel(/Your rough prompt/);
    await expect(rough).toBeVisible();
    await rough.fill("Fake rough prompt: write about bikes for a made-up shop");
    await expect(rough).toHaveValue("Fake rough prompt: write about bikes for a made-up shop");
    await expectHealthy(page, problems);
  });

  test("typing a fake scenario enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(TARGET);
    const scenario = page.getByLabel(/What should the AI do\?/);
    await expect(scenario).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await scenario.fill("Fake scenario: act as a support agent for a fake bike shop");
    await expect(start).toBeEnabled();
    await scenario.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker shows a no-match message with curly quotes for a fake search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(TARGET);
    const picker = page.getByRole("button", { name: "Switch agent. Prompt Engineer" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText(/No agent matches/)).toBeVisible();
    await expect(page.getByText("No agent matches \u201CZzz no such fake agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
