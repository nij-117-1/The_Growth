import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/riddle", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e330");
  });

  test("the page loads and shows its heading and session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/riddle");
    await expect(page.getByRole("heading", { name: "Riddle Generator", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your riddle sessions" })).toBeVisible();
    await expect(page.locator("header").getByRole("button", { name: "New session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session opens the riddle form with its settings", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/riddle");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();

    await expect(page.getByRole("button", { name: "All sessions" })).toBeVisible();
    await expect(page.getByLabel("Theme (optional)")).toBeVisible();
    await expect(page.getByLabel("Theme (optional)")).toHaveAttribute("placeholder", "e.g. lighthouses, space");
    await expect(page.getByText("Leave blank for a surprise.")).toBeVisible();
    await expect(page.getByLabel("Difficulty")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows before any riddle is made", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/riddle");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();

    await expect(page.getByText("No riddle yet", { exact: true })).toBeVisible();
    await expect(page.getByText("Press New riddle to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "New riddle" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the More options section reveals riddle type and thinking skill", async ({ page }) => {
    await page.goto("/think/riddle");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();

    const more = page.getByText("More options", { exact: false });
    await expect(more).toBeVisible();
    await more.click();
    await expect(page.getByText("Riddle Type", { exact: true })).toBeVisible();
    await expect(page.getByText("Thinking skill", { exact: true })).toBeVisible();
  });

  test("a typed theme stays in the form and the session list is reachable again", async ({ page }) => {
    await page.goto("/think/riddle");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();

    const theme = page.getByLabel("Theme (optional)");
    await theme.fill("lighthouses");
    await expect(theme).toHaveValue("lighthouses");

    await page.getByRole("button", { name: "All sessions" }).click();
    await expect(page.getByRole("heading", { name: "Your riddle sessions" })).toBeVisible();
  });

  // Not exercised on purpose: "New riddle", "Check answer", "Get a hint" and "Next riddle" all call an AI model.
  // Past-riddle history and "Continue this riddle" need a riddle to exist first, so they are not covered here.
});
