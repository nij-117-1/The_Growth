import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/test-yourself/mcq", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e307");
  });

  test("the page loads and shows the session list with its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("header").getByRole("button", { name: "New session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the session list shows its empty state or existing sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    // Sessions persist between runs for this seeded account, so accept either state.
    const empty = page.getByText("No sessions yet. Start a new one to begin.", { exact: true });
    const rows = page.getByRole("list").getByRole("listitem");
    await expect(empty.or(rows.first())).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("New session opens the MCQ form with its topic field and Generate button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByRole("button", { name: "All sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible();
    await expect(page.getByText("Number of Questions", { exact: true })).toBeVisible();
    // Generate calls an AI model, so it is only checked for visibility and state, never pressed.
    await expect(page.getByRole("button", { name: "Generate MCQs", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty result state shows a prompt and example topics that fill the Topic field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByText("No questions yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Try a topic", { exact: true })).toBeVisible();

    // Example topic buttons only fill the field. They do not call the model.
    await page.getByRole("button", { name: "Database Indexing", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toHaveValue("Database Indexing");
    await expectHealthy(page, problems);
  });

  test("the All sessions button returns to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "All sessions", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your MCQ set sessions", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
