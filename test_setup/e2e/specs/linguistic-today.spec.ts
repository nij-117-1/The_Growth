import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Today's Session only shows once a language pair is chosen. If the fake account has none, pick a
// made-up custom language on /linguistic (a profile save, no model call). Later runs skip this.
async function ensurePair(page: Page): Promise<void> {
  await page.goto("/linguistic/today");
  const needsPair = page.getByText("Choose a language pair before using this tool.");
  const start = page.getByRole("button", { name: "Start today's session", exact: true });
  await expect(needsPair.or(start).first()).toBeVisible({ timeout: 20_000 });
  if (!(await needsPair.isVisible())) return;
  await page.goto("/linguistic");
  await page.getByRole("combobox", { name: "I am learning" }).click();
  await page.getByRole("option", { name: "Custom…" }).click();
  await page.getByLabel("I am learning, custom").fill("Fake Tongue");
  await page.getByRole("button", { name: "Start learning", exact: true }).click();
  await page.goto("/linguistic/today");
  await expect(start).toBeVisible({ timeout: 30_000 });
}

// The fake account has no saved words, so starting a session skips the review step and opens
// "Learn one new thing". The step counter still counts from 1 of 3 over all three steps, so it reads "Step 2 of 3".
async function startSession(page: Page): Promise<void> {
  await page.goto("/linguistic/today");
  await page.getByRole("button", { name: "Start today's session", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Learn one new thing", exact: true })).toBeVisible({ timeout: 10_000 });
}

test.describe("/linguistic/today", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e224");
    await ensurePair(page);
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/today");
    await expect(page.getByRole("heading", { name: "Today's Session", exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the first-run state lists the three steps and a start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/today");
    const stations = page.getByRole("list", { name: "Today's three steps" });
    await expect(stations.getByRole("listitem")).toHaveCount(3, { timeout: 20_000 });
    await expect(stations.getByText(/^Nothing is due today|^\d+ saved words? (is|are) due/)).toBeVisible();
    await expect(stations.getByText("Use", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Places covered: \d+ of \d+$/)).toBeVisible();
    await expect(page.getByText("About ten minutes. You can skip any step.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start today's session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("starting the session opens the learn step with the phrase button ready", async ({ page }) => {
    const problems = watchPage(page);
    await startSession(page);
    await expect(page.getByText(/^Step 2 of 3 · /)).toBeVisible();
    // "Show me the phrases" calls the AI model, so it is only checked for being enabled, not clicked.
    await expect(page.getByRole("button", { name: "Show me the phrases", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("skipping through the steps reaches the wrap-up without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await startSession(page);

    await page.getByRole("button", { name: "Skip this step", exact: true }).click();

    // Use it: "Start the scene" calls the AI model, so it is only checked for being enabled.
    await expect(page.getByRole("heading", { name: "Use it", exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("button", { name: "Start the scene", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Skip this step", exact: true }).click();

    // Done: nothing was practised, so the wrap-up says so and offers the next places.
    await expect(page.getByRole("heading", { name: "Session done", exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("You skipped every step this time.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^More for / })).toBeVisible();
    await expect(page.getByRole("link", { name: "Practise a longer conversation" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Start another session returns to the first-run state", async ({ page }) => {
    const problems = watchPage(page);
    await startSession(page);
    await page.getByRole("button", { name: "Skip this step", exact: true }).click();
    await page.getByRole("button", { name: "Skip this step", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Session done", exact: true })).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Start another session", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start today's session", exact: true })).toBeVisible({ timeout: 10_000 });
    await expectHealthy(page, problems);
  });
});
