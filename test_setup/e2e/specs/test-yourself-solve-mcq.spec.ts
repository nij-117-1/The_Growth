import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const MITOCHONDRIA = "What is the primary function of the mitochondria?";

test.describe("/test-yourself/solve-mcq", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e309");
  });

  test("the page loads and shows the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "New session", exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new session opens the solver form with the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByLabel("Question", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Option A", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Option B", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Solve the Question" })).toBeEnabled();

    // First-run state: no result yet, with example questions to try.
    await expect(page.getByText("No analysis yet")).toBeVisible();
    await expect(page.getByRole("button", { name: new RegExp(MITOCHONDRIA) })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example question fills the question and options", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await page.getByRole("button", { name: new RegExp(MITOCHONDRIA) }).click();

    await expect(page.getByLabel("Question", { exact: true })).toHaveValue(new RegExp(MITOCHONDRIA));
    await expect(page.getByLabel("Option A", { exact: true })).toHaveValue("Protein synthesis");
    await expect(page.getByLabel("Option B", { exact: true })).toHaveValue("ATP production");
    await expectHealthy(page, problems);
  });

  test("pasting a whole question splits it into the fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    const question = page.getByLabel("Question", { exact: true });
    await question.focus();
    await question.evaluate((element) => {
      const data = new DataTransfer();
      data.setData("text", "Which colour is the sky?\nA) Red\nB) Blue\nC) Green");
      element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });

    await expect(question).toHaveValue("Which colour is the sky?");
    await expect(page.getByLabel("Option A", { exact: true })).toHaveValue("Red");
    await expect(page.getByLabel("Option B", { exact: true })).toHaveValue("Blue");
    await expect(page.getByLabel("Option C", { exact: true })).toHaveValue("Green");
    await expectHealthy(page, problems);
  });

  test("options can be added and removed, and a guess can be picked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByLabel("Option E", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Add option" }).click();
    await expect(page.getByLabel("Option E", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Remove option E" }).click();
    await expect(page.getByLabel("Option E", { exact: true })).toHaveCount(0);

    const guessB = page.getByRole("button", { name: "B", exact: true });
    await guessB.click();
    await expect(guessB).toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("the screenshot and context options open on demand", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/solve-mcq");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await page.getByText("Or use a screenshot or photo").click();
    await expect(page.getByText("Screenshot (optional)", { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
