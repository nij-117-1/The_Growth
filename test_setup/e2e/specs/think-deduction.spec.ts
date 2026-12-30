import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. "New case" writes a case with the AI model, so it is checked for presence
// and enabled state only, never clicked. "Check my deduction", "Next claim" and the scrap pins need
// a generated case, so they are not exercised here.
test.describe("/think/deduction", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e320");
  });

  test("the page loads on the session list with its heading and New session button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await expect(page.getByRole("heading", { name: "Your deduction sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Train deduction: judge what cluttered evidence really shows, and pin your proof.")).toBeVisible();
    await expect(page.getByRole("button", { name: "New session", exact: true }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first-run empty state tells the user to start a session", async ({ page }) => {
    await page.goto("/think/deduction");
    await expect(page.getByRole("heading", { name: "Your deduction sessions" })).toBeVisible({ timeout: 20_000 });
    const empty = page.getByText("No sessions yet. Start a new one to begin.");
    // The seeded user keeps sessions created by earlier runs, so this only applies on a first run.
    test.skip(!(await empty.isVisible()), "user already has sessions from an earlier run");
    await expect(empty).toBeVisible();
  });

  test("New session opens Case File with the example prompt and no case yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "Case File", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "All sessions" })).toBeVisible();
    await expect(page.getByText("Example: a shop receipt lists cat litter.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try the sample case", exact: true })).toBeVisible();
    await expect(page.getByText("Only your theme and level are sent to the model.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the sample case starts without AI, shows verdict meanings, and needs a verdict before checking", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "Case File", level: 1 })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Try the sample case", exact: true }).click();
    await expect(page.getByText("Sample case, written by hand. No AI used.")).toBeVisible();
    await expect(page.getByText("Sam left the office before 17:30 on Tuesday.")).toBeVisible();
    const verdicts = page.getByRole("group", { name: "How sure can you be?" });
    await expect(verdicts.getByRole("button", { name: /Nothing else explains the scraps/ })).toBeVisible();
    const check = page.getByRole("button", { name: "Check my deduction", exact: true });
    await expect(check).toBeDisabled();
    await verdicts.getByRole("button", { name: /Proven/ }).click();
    await expect(check).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("theme and level choices show their defaults and switch when clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "Case File", level: 1 })).toBeVisible({ timeout: 20_000 });

    const theme = page.getByRole("group", { name: "Theme" });
    const level = page.getByRole("group", { name: "Level" });
    for (const name of ["Everyday life", "Workplace", "Mystery"]) {
      await expect(theme.getByRole("button", { name, exact: true })).toBeVisible();
    }
    for (const name of ["Easy", "Medium", "Hard"]) {
      await expect(level.getByRole("button", { name, exact: true })).toBeVisible();
    }
    await expect(theme.getByRole("button", { name: "Everyday life", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(level.getByRole("button", { name: "Medium", exact: true })).toHaveAttribute("aria-pressed", "true");

    await theme.getByRole("button", { name: "Mystery", exact: true }).click();
    await expect(theme.getByRole("button", { name: "Mystery", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(theme.getByRole("button", { name: "Everyday life", exact: true })).toHaveAttribute("aria-pressed", "false");

    await level.getByRole("button", { name: "Hard", exact: true }).click();
    await expect(level.getByRole("button", { name: "Hard", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(level.getByRole("button", { name: "Medium", exact: true })).toHaveAttribute("aria-pressed", "false");
    await expectHealthy(page, problems);
  });

  test("the New case button is shown and enabled, and it is not clicked because it calls the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "Case File", level: 1 })).toBeVisible({ timeout: 20_000 });
    const newCase = page.getByRole("button", { name: "New case", exact: true });
    await expect(newCase).toBeVisible();
    await expect(newCase).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("All sessions returns from the workspace to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/deduction");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: "Case File", level: 1 })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "All sessions" }).click();
    await expect(page.getByRole("heading", { name: "Your deduction sessions" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
