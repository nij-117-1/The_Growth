import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-explain (the built-in "Explainer" agent).
// No test clicks Send, a starter prompt, or a Start button, because each one sends text to a model.
// The sidebar "New chat" button is used to open the composer, so the tests do not depend on whether
// earlier runs left an empty conversation for this fake user.
test.describe("/chat/agents?agent=builtin-explain", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e031");
  });

  test("the page opens with the Explainer agent selected and the conversation list shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-explain");
    await expect(page.getByRole("button", { name: "Switch agent. Explainer" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("complementary", { name: "Conversation history" })).toBeAttached({ timeout: 20_000 });
    await expect(page.getByText("No model set").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("New chat opens the message composer for the Explainer without sending anything", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-explain");
    await page.getByRole("button", { name: "New chat" }).first().click({ timeout: 20_000 });
    const message = page.getByLabel("Message", { exact: true });
    await expect(message).toBeVisible({ timeout: 20_000 });
    await expect(message).toBeEnabled();
    await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("typing into the composer fills the box and enables Send, without clicking Send", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-explain");
    await page.getByRole("button", { name: "New chat" }).first().click({ timeout: 20_000 });
    const message = page.getByLabel("Message", { exact: true });
    await expect(message).toBeVisible({ timeout: 20_000 });
    await message.fill("Fake question: how does a fake tide pool work?");
    await expect(message).toHaveValue("Fake question: how does a fake tide pool work?");
    await expect(page.getByRole("button", { name: "Send message" })).toBeEnabled();
    await message.fill("");
    await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker lists the Explainer, filters by search, and shows a no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-explain");
    const picker = page.getByRole("button", { name: "Switch agent. Explainer" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Explainer");
    await expect(page.getByRole("button", { name: /Explainer/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText("No agent matches", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
