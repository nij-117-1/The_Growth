import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/rewriter", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e217");
  });

  test("the old rewriter address redirects to the Writer agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/rewriter");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-writer/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the Writer agent shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/rewriter");
    await expect(page.getByRole("heading", { name: "How can Writer help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the chat input for Writer is visible and enabled, without sending anything", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/rewriter");
    await expect(page.getByRole("heading", { name: "How can Writer help?" })).toBeVisible({ timeout: 20_000 });
    // The message is never sent: sending would call an AI model.
    await expect(page.getByPlaceholder("Message your agent")).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker shows a no-match message for a search with no results", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/rewriter");
    await expect(page.getByRole("heading", { name: "How can Writer help?" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Switch agent\. Writer/ }).first().click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("zzqx no such agent");
    // The agent picker uses curly quotes (agent-picker.tsx).
    await expect(page.getByText("No agent matches \u201Czzqx no such agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
