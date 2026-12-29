import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /tools/prompt-generator. This page only redirects to
// /chat/agents?agent=builtin-prompt-engineer (see webui/src/app/(authenticated)/tools/prompt-generator/page.tsx).
// The agent screen itself is covered in depth by chat-agents-agent-builtin-prompt-engineer.spec.ts.
// No test clicks Start, a starter prompt or Send, because each one sends text to a model.
test.describe("/tools/prompt-generator", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e343");
  });

  test("the old route redirects to the Prompt Engineer agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/prompt-generator");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-prompt-engineer/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("after the redirect the Prompt Engineer agent is selected and its heading shows", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/prompt-generator");
    await expect(page.getByRole("button", { name: "Switch agent. Prompt Engineer" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Prompt Engineer help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the empty state with a disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/prompt-generator");
    await expect(page.getByLabel(/What should the AI do\?/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText("Fill in a field to start.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
