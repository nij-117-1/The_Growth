import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Character maker. "Get AI feedback" and "New AI task" call a model and are NOT clicked here.
// Only "Save only", "Another task" and "Delete" are exercised (no model call).
test.describe("/gym/x/studio-writing-character", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e156");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-writing-character");
    await expect(page.getByRole("heading", { level: 1, name: "Character maker" })).toBeVisible();
    await expect(page.getByText("Create someone who feels real.", { exact: false })).toBeVisible();
    await expect(page.getByText("About 10 minutes.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: /Writing/ })).toHaveAttribute("href", "/create/studio/writing");
    await expectHealthy(page, problems);
  });

  test("the task card shows a starter and 'Another task' changes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-writing-character");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("A retired referee who cannot stop judging small things.");
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("A cheerful locksmith with one secret.");
    await expect(task).not.toContainText("A retired referee");
    await expectHealthy(page, problems);
  });

  test("the attempt form shows the right controls and no field or photo input", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-writing-character");
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toHaveAttribute("placeholder", "Who are they? What do they want and fear?");
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByLabel("Photo of your work")).toHaveCount(0);
    // Both submit buttons stay disabled until there is text.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    // Model-calling control: checked for visibility and enabled state only, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a saved attempt appears in past attempts and can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-writing-character");
    const history = page.getByRole("complementary", { name: "Past attempts" });

    // A unique token per run, so this test only looks at the entry it just saved.
    // Earlier runs may have left their own entries on the fake account.
    const token = `run-${Date.now().toString(36)}`;
    const attempt = `Character ${token}: Mara Vell is a night baker who hides a stolen recipe.`;
    const entry = history.locator("details", { hasText: token });
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    await expect(entry).toHaveCount(1);
    // Error messages use role="alert" with text. Ignore the empty Next.js route announcer.
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);

    // Delete it with the two-tap confirmation.
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entry).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the back link returns to the Writing studio", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-writing-character");
    await page.getByRole("link", { name: /Writing/ }).first().click();
    await expect(page).toHaveURL(/\/create\/studio\/writing/);
    await expectHealthy(page, problems);
  });
});
