import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /tools/message-refiner. The page is a server redirect to
// /chat/agents?agent=builtin-writing-assistant, so these tests check the redirect and the
// refiner form it lands on. No test clicks Start, a starter prompt, or the chat Send control,
// because each one sends text to a model.
test.describe("/tools/message-refiner", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e342");
  });

  test("the old route redirects to the Writing Assistant agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/message-refiner");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-writing-assistant/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("after the redirect the Writing Assistant heading and description are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/message-refiner");
    await expect(page.getByRole("heading", { name: "How can Writing Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Polishes messages, rewrites text, drafts posts and suggests names.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the refiner form shows the message, tone and audience fields, with Start disabled when empty", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/message-refiner");
    await expect(page.getByLabel(/^Message or text to refine/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel(/^Tone/)).toBeVisible();
    await expect(page.getByLabel(/^Who receives it/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("typing a fake message enables Start, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/message-refiner");
    const message = page.getByLabel(/^Message or text to refine/);
    await expect(message).toBeVisible({ timeout: 20_000 });
    await message.fill("Fake note: the garden shed key is under the blue pot.");
    await expect(message).toHaveValue("Fake note: the garden shed key is under the blue pot.");
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker search shows the no-match message with curly quotes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/message-refiner");
    const picker = page.getByRole("button", { name: "Switch agent. Writing Assistant" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText("No agent matches \u201CZzz no such fake agent\u201D.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
