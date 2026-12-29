import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the Tutor agent, then starts a blank chat from the no-conversation pane. Nothing is sent to a model. */
async function openNewChat(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/chat/tutor");
  // A fresh account shows the no-conversation pane. An account with an old thread opens it, so use the New chat button instead.
  const pane = page.getByRole("button", { name: "Start new chat", exact: true });
  const newChat = page.getByRole("button", { name: "New chat", exact: true }).first();
  await expect(pane.or(newChat)).toBeVisible({ timeout: 20_000 });
  if (await pane.isVisible()) await pane.click({ timeout: 15_000 });
  else await newChat.click({ timeout: 15_000 });
  await expect(page.getByRole("textbox", { name: "Message", exact: true })).toBeVisible({ timeout: 20_000 });
}

// Route: /chat/tutor. This is a server redirect to /chat/agents?agent=builtin-explainer,
// which is the Tutor agent (its id was kept as "builtin-explainer").
// No test clicks Start, a starter prompt, a follow-up chip or Send, because each one sends text to a model.
test.describe("/chat/tutor", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e041");
  });

  test("the page redirects to the Tutor agent and shows either the no-conversation pane or the composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/tutor");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-explainer/, { timeout: 20_000 });
    await expect(
      page.getByText("No conversation selected").or(page.getByRole("textbox", { name: "Message", exact: true })),
    ).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the agent picker shows Tutor as the selected agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/tutor");
    await expect(page.getByRole("button", { name: "Switch agent. Tutor" }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the chat settings hold the Topic and background, and a fake topic is saved to the chat", async ({ page }) => {
    const problems = watchPage(page);
    await openNewChat(page);
    await page.getByText("Chat settings", { exact: true }).click();
    const topic = page.getByLabel("Topic", { exact: true });
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Your background and goals")).toBeVisible();
    await topic.fill("Fake topic: binary search trees");
    await expect(topic).toHaveValue("Fake topic: binary search trees");
    // Leaving the field saves the settings with this chat. Nothing is sent to a model.
    await page.getByLabel("Your background and goals").focus();
    await topic.blur();
    await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a new chat shows the four starter prompts without sending any of them", async ({ page }) => {
    const problems = watchPage(page);
    await openNewChat(page);
    await expect(page.getByRole("heading", { name: "How can Tutor help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Give me an overview and where to start", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Explain how DNS works like I am 12", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Quiz me to find out what I already know", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Teach me recursion by asking questions", exact: true })).toBeVisible();
    // Starters are visible only. Clicking one would send a prompt to a model.
    await expectHealthy(page, problems);
  });

  test("an old session link redirects to a Tutor thread id in the URL", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/tutor?session=e2e-fake-session");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-explainer&thread=/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
