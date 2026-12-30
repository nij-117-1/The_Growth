import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Opens the lobby. With one session the page opens it directly; with more, the session list shows
 * first and a new session is started. Nothing is submitted, so no model is called.
 */
async function openLobby(page: Page): Promise<void> {
  await page.goto("/think/battleground");
  const enter = page.getByRole("button", { name: "Enter the battleground" });
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(enter.or(newSession)).toBeVisible({ timeout: 20_000 });
  if (await newSession.isVisible()) await newSession.click();
  await expect(enter).toBeVisible({ timeout: 20_000 });
}

test.describe("/think/battleground", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e313");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/battleground");
    await expect(page.getByRole("heading", { name: "Battleground Simulator", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the lobby shows the battleground cards and says what is sent to the model", async ({ page }) => {
    const problems = watchPage(page);
    await openLobby(page);
    await expect(page.getByRole("button", { name: "Enter the battleground" })).toBeEnabled();
    await expect(page.getByRole("radio", { name: /Surprise me/ })).toBeChecked();
    await expect(page.getByText("Your settings and moves are sent to your AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Personalise reveals the callsign and background fields, and typed text is kept", async ({ page }) => {
    const problems = watchPage(page);
    await openLobby(page);
    await page.getByText("Personalise", { exact: false }).first().click();
    const callsign = page.getByLabel("Callsign");
    await expect(callsign).toBeVisible();
    await expect(page.getByLabel("Background")).toBeVisible();
    await callsign.fill("Test Callsign Nine");
    await expect(callsign).toHaveValue("Test Callsign Nine");
    await expectHealthy(page, problems);
  });

  test("a card, the difficulty and a custom battleground can be chosen", async ({ page }) => {
    const problems = watchPage(page);
    await openLobby(page);
    await page.getByText("Naval blockade", { exact: true }).click();
    await expect(page.getByRole("radio", { name: /Naval blockade/ })).toBeChecked();
    await page.getByText("Hard", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Hard" })).toBeChecked();
    await page.getByLabel("Or name your own battleground").fill("Port under drone attack");
    await expect(page.getByRole("radio", { name: /Naval blockade/ })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("All sessions returns to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await openLobby(page);
    await page.getByRole("button", { name: "All sessions" }).click();
    await expect(page.getByRole("heading", { name: "Your battleground sessions" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
