import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Picks the first option of the current question and waits for the feedback line. */
async function answerFirstOption(page: Page): Promise<void> {
  await page.getByRole("region", { name: "Question" }).locator("li button").first().click();
  await expect(page.getByRole("status").getByText(/^(Right\.|Not quite\.)/)).toBeVisible();
}

test.describe("/think/numbers", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e326");
  });

  test("the page loads with its title, blurb, breadcrumb and start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/numbers");
    await expect(page.getByRole("heading", { level: 1, name: "Number Sense" })).toBeVisible();
    await expect(page.getByText("Mental maths and quick estimates.", { exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start 6 questions" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the setup panel shows only the number skill, its level, and the timed option", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/numbers");

    const skill = page.getByRole("term").filter({ hasText: "Number sense" });
    await expect(skill).toBeVisible();
    // Empty state reads "Not tried yet"; otherwise "Level n of N · x of last y right".
    await expect(skill.locator("xpath=following-sibling::dd[1]")).toHaveText(/^(Not tried yet|Level \d+ of \d+ · \d+ of last \d+ right)$/);

    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a full six-question session shows each question, feedback and a result with go again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/numbers");

    await page.getByRole("button", { name: "Start 6 questions" }).click();
    for (let i = 1; i <= 6; i++) {
      await expect(page.getByText(`Question ${i} of 6 · Number sense`)).toBeVisible();
      await expect(page.getByRole("heading", { name: /Work it out in your head\.|Which is closest\?/ })).toBeVisible();
      await answerFirstOption(page);
      // Timed mode is off, so the feedback line has no "Answered in" part.
      await expect(page.getByRole("status").getByText("Answered in", { exact: false })).toHaveCount(0);
      await page.getByRole("button", { name: i === 6 ? "See result" : "Next question" }).click();
    }

    await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeVisible();
    await expect(page.getByText("could not be saved", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("timed mode adds the time to each answer and a speed summary at the end", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/numbers");

    await page.getByRole("checkbox", { name: /Timed mode/ }).check();
    await page.getByRole("button", { name: "Start 6 questions" }).click();
    for (let i = 1; i <= 6; i++) {
      await expect(page.getByText(`Question ${i} of 6 · Number sense`)).toBeVisible();
      await answerFirstOption(page);
      if (i === 1) {
        await expect(page.getByRole("status").getByText(/^(Right\.|Not quite\.) Answered in /)).toBeVisible();
      }
      await page.getByRole("button", { name: i === 6 ? "See result" : "Next question" }).click();
    }

    await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    await expect(page.getByText(/^(Mental maths|Estimates):/).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
