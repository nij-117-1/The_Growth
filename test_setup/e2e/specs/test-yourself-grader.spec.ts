import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/test-yourself/grader";

/**
 * The page opens on a session picker. "New session" (exact name) starts a fresh session with an empty
 * draft, so each test starts from a clean form and never submits text left by an earlier test.
 */
async function startNewSession(page: Page): Promise<void> {
  // The first match is the picker's own "New session" button, not a saved session row.
  const newSession = page.getByRole("button", { name: "New session", exact: true }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByLabel("Your answer")).toBeVisible({ timeout: 20_000 });
}

test.describe("/test-yourself/grader", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e305");
  });

  test("the page loads and shows its session picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Your grading sessions" })).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page.getByText("Score your answer, see what to fix first, and compare it with a stronger one."),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new session shows the question, answer, photo and goal fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await startNewSession(page);
    await expect(page.getByLabel("Question or task")).toBeVisible();
    await expect(page.getByLabel("Your answer")).toBeVisible();
    // Disclosure titles are <summary> elements, so they are matched by text.
    await expect(page.getByText("Attach a photo of your answer (optional)")).toBeVisible();
    await expect(page.getByText(/Goal, situation and level/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Grade my answer" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows 'No grade yet' and a labelled example before any grading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await startNewSession(page);
    await expect(page.getByText("No grade yet")).toBeVisible();
    // The example is made up, so it must say so.
    await expect(page.getByText("This is a made-up example. Yours will look like this once you grade an answer.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("'Fill in an example' fills the form with fake text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await startNewSession(page);
    await page.getByRole("button", { name: "Fill in an example" }).click();
    await expect(page.getByLabel("Your answer")).toHaveValue("I would listen and offer a refund.");
    await expect(page.getByLabel("Question or task")).toHaveValue(
      "How would you de-escalate this situation?",
    );
    await expectHealthy(page, problems);
  });

  test("submitting an empty answer shows the 'nothing to grade' message without calling a model", async ({
    page,
  }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await startNewSession(page);
    // The question is required by the form schema, so fill only the question and leave the answer empty.
    await page.getByLabel("Question or task").fill("How would you de-escalate an angry customer?");
    await page.getByRole("button", { name: "Grade my answer" }).click();
    await expect(page.getByText("Type your answer, or attach a photo of it below.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("submitting with no question shows the required-question message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await startNewSession(page);
    await page.getByRole("button", { name: "Grade my answer" }).click();
    await expect(page.getByText("Enter the question or task you answered")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
