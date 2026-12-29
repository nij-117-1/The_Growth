import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The roleplay page opens on its session list; the chat form appears after a session is opened. */
async function openNewSession(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { name: "Your roleplay sessions" })).toBeVisible();
  // The first match is the "New session" create button; later matches are existing session rows.
  await page.getByRole("button", { name: "New session", exact: true }).first().click();
  await expect(page.getByLabel("Scene", { exact: true })).toBeVisible({ timeout: 20_000 });
}

test.describe("/linguistic/language-tester/roleplay", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e209");
  });

  test("the old roleplay link redirects to Roleplay Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/roleplay");
    await expect(page).toHaveURL(/\/linguistic\/roleplay$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Your roleplay sessions" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the page loads, lists sessions, and opens the scene form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay");
    await openNewSession(page);
    await expect(page.getByRole("heading", { name: "Roleplay Chat" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Surprise me" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Manage my personas" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new session shows the first-run state inviting the learner to speak first", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay");
    await openNewSession(page);
    await expect(page.getByText("You speak first")).toBeVisible();
    await expect(page.getByLabel("Your message")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("picking an everyday scene loads its character into the form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay");
    await openNewSession(page);
    await page.getByLabel("Scene", { exact: true }).click();
    await page.getByRole("option", { name: "Ordering at a busy café" }).click();
    await expect(page.getByText("Loaded “Ordering at a busy café”.")).toBeVisible();
    await expect(page.getByLabel("Who you are talking to")).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the AI scene generator and level picker are shown but the AI is not called", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay");
    await openNewSession(page);
    // Not clicked: "Create scene with AI" calls the AI model.
    await expect(page.getByRole("button", { name: "Create scene with AI" })).toBeEnabled();
    await expect(page.getByLabel("Or describe your own (optional)")).toBeVisible();
    await expect(page.getByLabel("Your level", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
