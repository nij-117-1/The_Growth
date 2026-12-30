import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/language-tester", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e206");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester");
    await expect(page.getByRole("heading", { name: "Multiple-Choice Test" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the language pair bar and the test settings", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester");
    const pairBar = page.getByText(/Learning .+|Choose a language pair before using this tool\./).first();
    await expect(pairBar).toBeVisible();
    await expect(page.getByLabel("Level")).toBeVisible();
    await expect(page.getByLabel("Situation")).toBeVisible();
    await expect(page.getByText("Questions", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start test" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the first-run empty state with example starts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester");
    await expect(page.getByText("Your test appears here")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ordering food at a café" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows a labelled example question", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester");
    await expect(page.getByText("Example question, in English, to show the format")).toBeVisible();
    await expect(page.getByText("Could I have the bill, please?")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("past scores are listed once a score is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester");
    await page.evaluate(() => {
      localStorage.setItem(
        "linguistic.language-tester.assessment.scores.v1",
        JSON.stringify([{ id: "spec-set", level: "B1", score: 4, total: 5, savedAt: new Date().toISOString() }]),
      );
    });
    await page.reload();
    await expect(page.getByText("Past scores")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the fill-in-the-blank tab opens its own page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/fib");
    await expect(page.getByRole("heading", { name: "Fill in the Blank" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Start practice" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the translation challenge tab opens with its direction field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await expect(page.getByRole("heading", { name: "Translation Challenge" }).first()).toBeVisible();
    await expect(page.getByLabel("Direction")).toBeVisible();
    await expect(page.getByRole("button", { name: "New challenge" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
