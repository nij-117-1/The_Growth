import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/test-yourself/expert-answer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e304");
  });

  test("the page loads and shows its heading and session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/expert-answer");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your answer sessions" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New session", exact: true }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session opens the form with the empty state and example questions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/expert-answer");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByLabel("Question", { exact: true })).toBeVisible();
    await expect(page.getByText("No answer yet")).toBeVisible();
    await expect(page.getByRole("button", { name: "How would you design a rate limiter?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Explain consensus mechanisms in blockchain." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("clicking an example question fills the Question box without generating", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/expert-answer");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    const question = page.getByLabel("Question", { exact: true });
    await page.getByRole("button", { name: "How would you design a rate limiter?" }).click();
    await expect(question).toHaveValue("How would you design a rate limiter?");
    await expectHealthy(page, problems);
  });

  test("More options shows the context, difficulty and format defaults", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/expert-answer");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await page.getByText("More options", { exact: true }).click();
    await expect(page.getByLabel("Context")).toHaveValue("Job Interview for Senior Developer");
    await expect(page.getByLabel("Custom Instructions (optional)")).toBeVisible();
    await expect(page.getByText("Response Format")).toBeVisible();
    await expect(page.getByText("Difficulty", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the AI data notice and an enabled submit button, not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/expert-answer");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByText("What you enter here is sent to an AI model", { exact: false })).toBeVisible();
    // Not exercised: "Generate Answer" calls an AI model.
    await expect(page.getByRole("button", { name: "Generate Answer" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
