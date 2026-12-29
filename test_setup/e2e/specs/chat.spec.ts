import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e028");
  });

  test("the page loads and redirects to the chat workspace", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New chat" }).or(page.getByText("No conversation selected"))).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the first-run prompt with starter ideas", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    await expect(page.getByRole("heading", { name: "How can Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Help me plan my day" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Summarise a topic for me" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the conversation history lists no chats for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    await expect(page.getByLabel("Search chats by title or message text")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("No conversations yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("searching chats keeps the typed text and shows no chats for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    const search = page.getByLabel("Search chats by title or message text");
    await expect(search).toBeVisible({ timeout: 20_000 });
    await search.fill("Harbour lantern picnic");
    await expect(search).toHaveValue("Harbour lantern picnic");
    await expect(page.getByText("No conversations yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent switcher opens with a search box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents");
    await page.getByRole("button", { name: /Switch agent/ }).click();
    await expect(page.getByPlaceholder("Search agents")).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
