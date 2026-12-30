import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/think/spatial";
const PROMPT = /^(Which option is this shape turned round \(not flipped over\)\?|Fold the .+ What does the paper look like when opened\?|Which way are you facing at the end\?)$/;
const PROGRESS = /^Question \d+ of 6 · Spatial · level \d+$/;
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

test.describe("/think/spatial", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e333");
  });

  test("the page loads with its title, blurb and a working breadcrumb", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Spatial Trainer" })).toBeVisible();
    await expect(page.getByText("Turn shapes, fold paper, keep your bearings.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toHaveAttribute("href", "/think");
    await expect(page.getByRole("button", { name: "Start 6 questions" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the setup panel shows the spatial skill, with no memory or timing options", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.locator("dl").getByText("Spatial", { exact: true })).toBeVisible();
    // Empty state is "Not tried yet"; after practice it shows the level and recent results.
    await expect(page.locator("dd").filter({ hasText: /^(Not tried yet|Level \d+ of \d+ · \d+ of last \d+ right)$/ })).toHaveCount(1);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByText("No time limit on memory questions")).toHaveCount(0);
    await expect(page.getByText("Timed mode")).toHaveCount(0);
    await expect(page.getByText("It is not an IQ test.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a question shows its progress, a spatial prompt and four options, with no memory step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start 6 questions" }).click();

    const region = page.getByRole("region", { name: "Question" });
    await expect(region.getByText(PROGRESS)).toBeVisible();
    await expect(region.getByRole("heading", { level: 2 })).toHaveText(PROMPT);
    await expect(region.locator("li button")).toHaveCount(4);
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
    await expect(region.getByText("Correct answer")).toHaveCount(1);
    await expect(page.getByRole("status").locator("p").nth(1)).not.toHaveText("");
    // Options cannot be changed after answering.
    await expect(region.locator("li button").first()).toHaveAttribute("aria-disabled", "true");

    await page.getByRole("button", { name: "Next question" }).click();
    await expect(region.getByText(/^Question 2 of 6 · Spatial · level \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a full session of six questions ends with a score and Go again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start 6 questions" }).click();

    const region = page.getByRole("region", { name: "Question" });
    let right = 0;
    for (let n = 1; n <= 6; n++) {
      await expect(region.getByText(new RegExp(`^Question ${n} of 6 · Spatial`))).toBeVisible();
      await expect(region.getByRole("heading", { level: 2 })).toHaveText(PROMPT);
      if (await answerFirstOption(page)) right++;
      const label = n < 6 ? "Next question" : "See result";
      await page.getByRole("button", { name: label }).click();
    }

    await expect(page.getByRole("region", { name: "Question" })).toHaveCount(0);
    await expect(page.getByText(`Done: ${right} of 6 right.`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
