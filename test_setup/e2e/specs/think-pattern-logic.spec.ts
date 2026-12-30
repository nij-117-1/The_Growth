import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/think/pattern-logic";
const PROMPT = /^(Which number comes next\?|Which tile completes the grid\?|Who is .+\?)$/;
const PROGRESS = /^Question \d+ of 6 · Pattern and logic · level \d+$/;
const FEEDBACK = /^(Right\.|Not quite\.)/;

/** Picks the first option of the current question, then returns whether the app marked it right. */
async function answerFirstOption(page: Page): Promise<boolean> {
  const region = page.getByRole("region", { name: "Question" });
  await region.locator("li button").first().click();
  const status = page.getByRole("status").filter({ hasText: FEEDBACK });
  await expect(status).toBeVisible();
  const text = (await status.locator("p").first().innerText()).trim();
  expect(text).toMatch(FEEDBACK);
  return text.startsWith("Right.");
}

test.describe("/think/pattern-logic", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e328");
  });

  test("the page loads with its title, blurb and the setup panel", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Pattern and Logic" })).toBeVisible();
    await expect(page.getByText("Sequences, picture grids and deduction.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toHaveAttribute("href", "/think");
    await expect(page.getByRole("button", { name: "Start 6 questions" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the setup panel shows the logic skill, and no memory or timing options", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const skill = page.locator("dl").getByText("Pattern and logic", { exact: true });
    await expect(skill).toBeVisible();
    // Empty state is "Not tried yet"; after practice it shows the level and recent results.
    await expect(page.locator("dd").filter({ hasText: /^(Not tried yet|Level \d+ of \d+ · \d+ of last \d+ right)$/ })).toHaveCount(1);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByText("No time limit on memory questions")).toHaveCount(0);
    await expect(page.getByText("Timed mode")).toHaveCount(0);
    await expect(page.getByText("It is not an IQ test.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a question shows its progress, a logic prompt and four answer options", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start 6 questions" }).click();

    const region = page.getByRole("region", { name: "Question" });
    await expect(region.getByText(PROGRESS)).toBeVisible();
    await expect(region.getByRole("heading", { level: 2 })).toHaveText(PROMPT);
    // Source (webui/src/features/gym/think/lib/logic.ts, options.ts): deduction has size [3,3,4,5,6][level-1]
    // people and offers min(size, 4) options. Level 1 is exactly 3. Sequence and matrix always offer 4.
    const levelText = await region.getByText(PROGRESS).innerText();
    const level = Number(/level (\d+)$/.exec(levelText)?.[1]);
    const prompt = (await region.getByRole("heading", { level: 2 }).innerText()).trim();
    const expected = prompt.startsWith("Who is ") ? Math.min([3, 3, 4, 5, 6][level - 1], 4) : 4;
    await expect(region.locator("li button")).toHaveCount(expected);
    await expect(page.getByRole("button", { name: "Hide and answer" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next question" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("answering shows Right or Not quite, the correct answer and an explanation, then Next works", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start 6 questions" }).click();
    await answerFirstOption(page);

    const region = page.getByRole("region", { name: "Question" });
    // Once answered, the correct option is always marked, and the explanation is shown.
    await expect(region.getByText("Correct answer")).toHaveCount(1);
    await expect(page.getByRole("status").locator("p").nth(1)).not.toHaveText("");
    // Options cannot be changed after answering.
    await expect(region.locator("li button").first()).toHaveAttribute("aria-disabled", "true");

    await page.getByRole("button", { name: "Next question" }).click();
    await expect(region.getByText(/^Question 2 of 6 · Pattern and logic · level \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a full run of six questions ends on a result that counts the right answers, and Go again restarts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start 6 questions" }).click();

    const region = page.getByRole("region", { name: "Question" });
    let right = 0;
    for (let i = 1; i <= 6; i++) {
      await expect(region.getByText(new RegExp(`^Question ${i} of 6 · Pattern and logic`))).toBeVisible();
      if (await answerFirstOption(page)) right++;
      const label = i === 6 ? "See result" : "Next question";
      await page.getByRole("button", { name: label }).click();
    }

    await expect(region).toHaveCount(0);
    await expect(page.getByText(new RegExp(`^Done: ${right} of 6 right\\.$`))).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeVisible();

    await page.getByRole("button", { name: "Go again" }).click();
    await expect(page.getByRole("region", { name: "Question" }).getByText(PROGRESS)).toBeVisible();
    await expect(page.getByText(/^Done:/)).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
