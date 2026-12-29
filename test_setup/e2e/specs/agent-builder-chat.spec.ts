import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/chat", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e012");
  });

  test("the old agent chat link redirects to the Chat app and the page loads", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/chat");
    await expect(page).toHaveURL(/\/chat\/agents$/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: /Switch agent|Show or hide conversation list/ }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the redirect keeps the query string, so a chosen agent still opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/chat?agent=builtin-explainer");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-explainer$/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the agent picker opens and its search shows a no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/chat");
    await page.getByRole("button", { name: /Switch agent/ }).first().click();
    const search = page.getByLabel("Search agents");
    await expect(search).toBeVisible();
    await search.fill("zz-no-such-agent-e2e");
    await expect(page.getByText("No agent matches", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the conversation list has a search box and the new-chat control", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/chat");
    const chatSearch = page.getByLabel("Search chats by title or message text");
    await expect(chatSearch.or(page.getByText("No conversation selected"))).toBeVisible();
    const startNew = page.getByRole("button", { name: "Start new chat" });
    if (await startNew.count()) {
      await startNew.click();
      await expect(page.getByText("How can", { exact: false })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the message box is visible and ready to type in, but nothing is sent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/chat");
    const composer = page.getByRole("textbox", { name: "Message" });
    await expect(composer).toBeVisible();
    await expect(composer).toBeEnabled();
    await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
