import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the page and starts a new session, so the three tabs are shown. No model is called. */
async function openWorkView(page: Page): Promise<void> {
  await page.goto("/communicate/joke-coach");
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByRole("tab", { name: "Work on a joke" })).toBeVisible({ timeout: 20_000 });
}

test.describe("/communicate/joke-coach", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e056");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/joke-coach");
    await expect(page.getByRole("heading", { name: "Joke Coach", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a new session shows the three tabs, opening on Work on a joke", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await expect(page.getByRole("tab", { name: "Work on a joke" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Practice", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Saved", exact: true })).toBeVisible();
    await expect(page.getByText("Your review appears here")).toBeVisible();
    await expect(page.getByText("Type or paste your joke.", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Try an example fills the joke box and the review button becomes usable", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    const box = page.getByLabel("Your joke", { exact: true });
    await expect(box).toHaveValue("");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    await expect(box).toHaveValue(/programmers prefer dark mode/);
    await expect(page.getByRole("button", { name: "Try an example", exact: true })).toHaveCount(0);
    // Review is not clicked: it would send the joke to a model.
    await expect(page.getByRole("button", { name: "Review my joke", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the topic helper and the audience options open on demand", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await page.getByText("No joke yet? Get one to start from", { exact: true }).click();
    // Write me a joke calls a model, so it is only checked as enabled.
    await expect(page.getByRole("button", { name: "Write me a joke", exact: true })).toBeEnabled();
    await expect(page.getByText("The joke it writes is AI-generated", { exact: false })).toBeVisible();
    await page.getByText("Who and where (optional)", { exact: true }).click();
    await expect(page.getByText("Audience", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Venue", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Practice tab shows its empty state and a usable setup form", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await page.getByRole("tab", { name: "Practice", exact: true }).click();
    await expect(page.getByText("No session yet", { exact: true })).toBeVisible();
    await expect(page.getByLabel("What do you want to get better at?")).toHaveValue(
      "Write a tight five minutes of original material.",
    );
    await expect(page.getByLabel("Your joke (optional)")).toBeEnabled();
    // Start practice session calls a model, so it is only checked as enabled.
    await expect(page.getByRole("button", { name: "Start practice session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Saved tab loads and shows its intro and an empty or list state", async ({ page }) => {
    const problems = watchPage(page);
    await openWorkView(page);
    await page.getByRole("tab", { name: "Saved", exact: true }).click();
    await expect(page.getByText("Your set list.", { exact: false })).toBeVisible();
    await expect(page.getByText("Loading saved jokes…")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByText("No saved jokes yet").or(page.getByRole("button", { name: "Work on it" }).first())).toBeVisible();
    await expectHealthy(page, problems);
  });
});
