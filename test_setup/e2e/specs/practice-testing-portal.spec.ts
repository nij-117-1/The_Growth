import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/practice/testing-portal", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e272");
  });

  /** The page opens on a session picker; the MCQ form only appears inside a session. */
  async function openNewSession(page: Page): Promise<void> {
    const picker = page.getByRole("region", { name: "Your MCQ set sessions" });
    await expect(picker.getByRole("heading", { name: "Your MCQ set sessions" })).toBeVisible({ timeout: 20_000 });
    // The header button comes before the session list in the DOM; session rows also match this name.
    await picker.getByRole("button", { name: "New session", exact: true }).first().click();
    await expect(page.getByLabel("Topic")).toBeVisible({ timeout: 20_000 });
  }

  test("the old route redirects to the MCQ generator and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/testing-portal");
    await expect(page).toHaveURL(/\/test-yourself\/mcq$/, { timeout: 20_000 });
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the MCQ session shows its topic field and an enabled Generate button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/testing-portal");
    await expect(page).toHaveURL(/\/test-yourself\/mcq$/, { timeout: 20_000 });
    await openNewSession(page);
    // Checked only, not clicked: pressing it would call an AI model.
    await expect(page.getByRole("button", { name: "Generate MCQs" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session starts in the empty state with suggested topics", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await openNewSession(page);
    await expect(page.getByText("No questions yet")).toBeVisible();
    await expect(page.getByText("Try a topic")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a suggested topic fills the Topic field without generating", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mcq");
    await openNewSession(page);
    await page.getByRole("button", { name: "Database Indexing" }).click();
    await expect(page.getByLabel("Topic")).toHaveValue("Database Indexing");
    await expect(page.getByText("No questions yet")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
