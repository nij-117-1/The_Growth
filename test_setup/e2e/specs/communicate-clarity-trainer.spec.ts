import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the page and starts a session, so the practice form is shown. No model is called. */
async function openWorkView(page: Page): Promise<void> {
  await page.goto("/communicate/clarity-trainer");
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByRole("button", { name: "Start practising" })).toBeVisible({ timeout: 20_000 });
}

test.describe("/communicate/clarity-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e046");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/clarity-trainer");
    await expect(page.getByRole("heading", { name: "Say It Straight", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of practice sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/clarity-trainer");
    await expect(page.getByRole("heading", { name: "Your practice sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session shows the practice form with its controls enabled", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await expect(page.getByLabel("Something real you need to say (optional)")).toBeEnabled();
    await expect(page.getByRole("button", { name: "Start practising" })).toBeEnabled();
    await expect(page.getByText("Say the point first. Then stop.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("More options reveals the length and situation fields", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await page.getByText("More options", { exact: true }).click();
    await expect(page.getByText("Ideal length", { exact: true })).toBeVisible();
    await expect(page.getByText("Type of situation", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Your role (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing a real situation keeps the text in the box", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    const situation = "Tell the client the Pinecrest demo moves to Friday because of a fake test delay.";
    await page.getByLabel("Something real you need to say (optional)").fill(situation);
    await expect(page.getByLabel("Something real you need to say (optional)")).toHaveValue(situation);
    await expectHealthy(page, problems);
  });

  test("the progress panel is hidden until a scenario has been scored", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await expect(page.getByText(/Your progress: average/)).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
