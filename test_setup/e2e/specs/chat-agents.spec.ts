import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/agents", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e029");
  });

  test("the page loads with the conversation history and an active agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    await expect(page.getByRole("complementary", { name: "Conversation history" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("textbox", { name: "Search chats by title or message text" })).toBeVisible();
    await expect(page.getByText("No conversations yet")).toBeVisible();
    await expect(page.getByRole("heading", { name: "How can Assistant help?" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an agent with no model shows the setup step, and no starter prompts that could not be answered", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    await expect(page.getByRole("heading", { name: "How can Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Set a model to start chatting" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open AI settings" })).toHaveAttribute("href", "/settings/ai");
    await expect(page.getByRole("button", { name: "Help me plan my day" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Summarise a topic for me" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("with no model the composer keeps typed text, and Send stays disabled with the reason shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    const message = page.getByRole("textbox", { name: "Message", exact: true });
    await expect(message).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
    await message.fill("Fake note: plan a picnic for the Harbour team");
    await expect(message).toHaveValue("Fake note: plan a picnic for the Harbour team");
    await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
    await expect(page.getByRole("status").filter({ hasText: "No model is set" })).toBeVisible();
    await message.fill("");
    await expectHealthy(page, problems);
  });

  test("the sidebar search on an account with no chats keeps the empty-history text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    const search = page.getByRole("textbox", { name: "Search chats by title or message text" });
    await expect(search).toBeVisible({ timeout: 20_000 });
    await search.fill("Harbour lantern picnic");
    await expect(search).toHaveValue("Harbour lantern picnic");
    await expect(page.getByText("No conversations yet")).toBeVisible();
    await expect(page.getByText("No chats match", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the agent picker opens, and its search reports when no agent matches", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    const picker = page.getByRole("button", { name: "Switch agent. Assistant" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText("No agent matches “Zzz no such fake agent”.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
