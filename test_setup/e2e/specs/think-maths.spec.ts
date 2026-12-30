import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/maths", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e325");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/maths");
    await expect(page.getByRole("heading", { name: "Maths", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new account sees the starting check and all ten topics", async ({ page }) => {
    await page.goto("/think/maths");
    await expect(page.getByRole("heading", { name: "Where should you start?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Find my starting point" })).toBeEnabled();
    for (const title of [
      "Adding and subtracting",
      "Multiplying",
      "Dividing",
      "Fractions",
      "Percentages",
      "Discounts, change and interest",
      "Ratios",
      "Units",
      "Chance",
      "Reading data",
    ]) {
      await expect(page.getByRole("button", { name: new RegExp(title) })).toBeVisible();
    }
    await expect(page.getByText("Not tried yet").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "My progress" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Think" })).toBeVisible();
  });

  test("opening a topic shows a question with an answer box", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: /Adding and subtracting/ }).click();
    const question = page.getByRole("region", { name: "Question" });
    await expect(question).toBeVisible();
    await expect(question).toContainText("Question 1 of 6");
    await expect(question).toContainText("Adding and subtracting");
    await expect(question.getByLabel(/Your answer/)).toBeVisible();
    await expect(question.getByRole("button", { name: "Check" })).toBeVisible();
  });

  test("an empty or non-number answer asks for a number", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: /Dividing/ }).click();
    const question = page.getByRole("region", { name: "Question" });
    await question.getByRole("button", { name: "Check" }).click();
    await expect(question.getByRole("alert")).toHaveText("Type a number, such as 12, 0.5 or 3/4.");

    await question.getByLabel(/Your answer/).fill("abc");
    await question.getByRole("button", { name: "Check" }).click();
    await expect(question.getByRole("alert")).toHaveText("Type a number, such as 12, 0.5 or 3/4.");
  });

  test("a wrong answer shows the right answer and steps, then a similar question", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: /Percentages/ }).click();
    const question = page.getByRole("region", { name: "Question" });
    await question.getByLabel(/Your answer/).fill("-98765");
    await question.getByRole("button", { name: "Check" }).click();

    await expect(question.getByText(/Not quite\. The answer is/)).toBeVisible();
    await expect(question.getByRole("listitem").first()).toBeVisible();
    await expect(question.getByLabel(/Your answer/)).toHaveAttribute("readonly", "");

    await question.getByRole("button", { name: "Next question" }).click();
    await expect(question).toContainText("Question 2 of 7");
    await expect(question).toContainText("a similar one");

    await question.getByRole("button", { name: "Stop without saving" }).click();
    await expect(page.getByRole("heading", { name: "Where should you start?" })).toBeVisible();
  });

  test("the starting check runs ten questions and can be stopped", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: "Find my starting point" }).click();
    const question = page.getByRole("region", { name: "Question" });
    await expect(question).toContainText("Question 1 of 10");
    await question.getByRole("button", { name: "Stop without saving" }).click();
    await expect(page.getByRole("button", { name: "Find my starting point" })).toBeVisible();
  });

  test("a paused round is still there after a reload", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: /Multiplying/ }).click();
    const question = page.getByRole("region", { name: "Question" });
    await question.getByLabel(/Your answer/).fill("42");
    await question.getByRole("button", { name: "Pause, finish later" }).click();
    await page.reload();
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(question.getByLabel(/Your answer/)).toHaveValue("42");
    await question.getByRole("button", { name: "Stop without saving" }).click();
    await expect(page.getByRole("button", { name: "Resume" })).toHaveCount(0);
  });

  test("the first step can be shown before answering", async ({ page }) => {
    await page.goto("/think/maths");
    await page.getByRole("button", { name: /Dividing/ }).click();
    const question = page.getByRole("region", { name: "Question" });
    await question.getByRole("button", { name: "Show me the first step" }).click();
    await expect(question.getByText("First step:")).toBeVisible();
  });
});
