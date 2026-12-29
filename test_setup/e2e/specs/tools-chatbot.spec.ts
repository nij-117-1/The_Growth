import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/chatbot is a legacy URL: it redirects to /chat/agents (the one Chat app).
// Sending, starters and the start form call a model, so they are not clicked here.
test.describe("/tools/chatbot", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e338");
  });

  test("the old chatbot URL redirects to Chat and shows the workspace", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/chatbot");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: /^Switch agent\./ }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the message box is visible and Send stays disabled while empty", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/chatbot");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    const message = page.getByLabel("Message", { exact: true });
    const send = page.getByRole("button", { name: "Send message" });
    if (await message.count()) {
      await expect(message).toBeVisible();
      await expect(send).toBeDisabled();
    } else {
      // The agent needs a start form first, so the composer is not shown yet.
      await expect(page.getByText(/How can .+ help\?|No conversation selected|Choose an agent/).first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the agent picker opens and lists agents", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/chatbot");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    const switcher = page.getByRole("button", { name: /^Switch agent\./ }).filter({ visible: true }).first();
    await switcher.click();
    const picker = page.getByRole("dialog").last();
    await expect(picker).toBeVisible();
    await expect(picker.getByRole("button", { name: "Manage agents" }).or(picker.getByRole("link", { name: "Manage agents" }))).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a search with no match shows the no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/chatbot");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await page.getByRole("button", { name: /^Switch agent\./ }).filter({ visible: true }).first().click();
    const picker = page.getByRole("dialog").last();
    await expect(picker).toBeVisible();
    const search = picker.getByRole("searchbox", { name: "Search agents" });
    // The search box only appears when the user has more agents than the threshold.
    test.skip((await search.count()) === 0, "search box shows only with more agents than the threshold");
    await search.fill("zzqqxx-no-such-agent");
    // Agent picker uses curly quotes (&ldquo; &rdquo;), unlike the chat-rooms form.
    await expect(picker.getByText("No agent matches \u201Czzqqxx-no-such-agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the conversation list can be hidden and shown on desktop", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tools/chatbot");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    const toggle = page.getByRole("button", { name: "Show or hide conversation list" });
    await expect(toggle).toBeVisible();
    const history = page.getByRole("complementary", { name: "Conversation history" });
    // Wide screens start with the list open; the toggle hides it, then shows it again.
    await expect(history).toBeVisible();
    await toggle.click();
    await expect(history).toBeHidden();
    await toggle.click();
    await expect(history).toBeVisible();
    await expectHealthy(page, problems);
  });
});
