import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-writer (the built-in "Writer" agent, with a canvas).
// No test clicks Start, Send, a starter prompt or a follow-up chip, because each one sends text to a model.
test.describe("/chat/agents?agent=builtin-writer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e038");
  });

  test("the page opens with the Writer agent selected in the agent picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    await expect(page.getByRole("button", { name: "Switch agent. Writer" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Writer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Drafts, rewrites and reshapes text in a canvas beside the chat.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the rewrite fields and a disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    await expect(page.getByRole("heading", { name: "How can Writer help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel(/^Text to rewrite/)).toBeVisible();
    await expect(page.getByLabel(/^What should change\?/)).toBeVisible();
    await expect(page.getByLabel(/^Tone/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText(/Fill in a field to start/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing text into the rewrite box enables Start, and clearing it disables Start again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    const text = page.getByLabel(/^Text to rewrite/);
    await expect(text).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await text.fill("Fake sample: the team meet on tuesday to talk about the new plan.");
    await expect(text).toHaveValue("Fake sample: the team meet on tuesday to talk about the new plan.");
    await expect(start).toBeEnabled();
    await text.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the goal and tone choices list the expected options and keep the chosen one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    const goal = page.getByLabel(/^What should change\?/);
    await expect(goal).toBeVisible({ timeout: 20_000 });
    for (const option of ["Improve the wording", "Fix errors only", "Shorten", "Simplify", "Expand"]) {
      await expect(goal.locator("option", { hasText: option })).toHaveCount(1);
    }
    await goal.selectOption("Shorten");
    await expect(goal).toHaveValue("Shorten");
    const tone = page.getByLabel(/^Tone/);
    await tone.selectOption("Friendly");
    await expect(tone).toHaveValue("Friendly");
    await expectHealthy(page, problems);
  });

  test("More options opens the audience and other-instructions fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    await expect(page.getByText("More options")).toBeVisible({ timeout: 20_000 });
    await page.getByText("More options").click();
    const audience = page.getByLabel(/^Audience/);
    await expect(audience).toBeVisible();
    await audience.fill("Fake audience: class of 2030");
    await expect(audience).toHaveValue("Fake audience: class of 2030");
    await expect(page.getByLabel(/^Other instructions/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent picker lists the Writer and can be searched for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-writer");
    const picker = page.getByRole("button", { name: "Switch agent. Writer" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Writer");
    await expect(page.getByRole("button", { name: /Writer/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText("No agent matches", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
