import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const DRILLS = [
  { id: "daily", title: "Daily Mix" },
  { id: "pattern-logic", title: "Pattern and Logic" },
  { id: "spatial", title: "Spatial Trainer" },
  { id: "numbers", title: "Number Sense" },
  { id: "focus-memory", title: "Focus and Memory" },
];

/**
 * Answers one question on screen, whatever its kind: studies and hides a memory card,
 * types digits, or picks the first option. Waits for the feedback line, then moves on.
 */
async function answerOne(page: Page, last: boolean): Promise<void> {
  const hide = page.getByRole("button", { name: "Hide and answer" });
  if (await hide.isVisible()) await hide.click();

  const digits = page.getByLabel("Your digits");
  if (await digits.isVisible()) {
    await digits.fill("1234");
    await page.getByRole("button", { name: "Check" }).click();
  } else {
    await page.getByRole("region", { name: "Question" }).locator("li button").first().click();
  }

  // Timed mode adds " Answered in …" to the same line, so match the start only.
  await expect(page.getByRole("status").getByText(/^(Right\.|Not quite\.)/)).toBeVisible();
  await page.getByRole("button", { name: last ? "See result" : "Next question" }).click();
}

test.describe("/think/[drill]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e312");
  });

  test("each drill page loads with its title, blurb and start button", async ({ page }) => {
    const problems = watchPage(page);
    for (const drill of DRILLS) {
      await page.goto(`/think/${drill.id}`);
      await expect(page.getByRole("heading", { level: 1, name: drill.title })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Start \d+ questions$/ })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("an unknown drill id shows the not found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/no-such-drill");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Start \d+ questions$/ })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the setup panel shows the skills of the drill and only its own options", async ({ page }) => {
    const problems = watchPage(page);

    await page.goto("/think/pattern-logic");
    await expect(page.getByText("Pattern and logic", { exact: true })).toBeVisible();
    await expect(page.getByText("Spatial", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).toHaveCount(0);

    await page.goto("/think/numbers");
    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).toHaveCount(0);

    await page.goto("/think/focus-memory");
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).toBeVisible();

    await expectHealthy(page, problems);
  });

  test("a pattern and logic session runs to a result with a count of right answers", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/pattern-logic");

    await page.getByRole("button", { name: "Start 6 questions" }).click();
    for (let i = 1; i <= 6; i++) {
      await expect(page.getByText(`Question ${i} of 6`)).toBeVisible();
      await answerOne(page, i === 6);
    }

    await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeVisible();
    await expect(page.getByText("could not be saved", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a focus and memory session with a timed, untimed memory mode runs without errors", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/focus-memory");

    await page.getByRole("checkbox", { name: /No time limit on memory questions/ }).check();
    await page.getByRole("checkbox", { name: /Timed mode/ }).check();
    await page.getByRole("button", { name: "Start 6 questions" }).click();

    for (let i = 1; i <= 6; i++) {
      await expect(page.getByText(`Question ${i} of 6`)).toBeVisible();
      await answerOne(page, i === 6);
    }

    await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    await expect(page.getByText("could not be saved", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("number keys answer, missed questions can be looked back at, and the hub shows today as done", async ({ page }) => {
    await page.goto("/think/numbers");
    const region = page.getByRole("region", { name: "Question" });
    let missed = 0;
    // Six picks of the first option are all right about once in 4000 runs; go again if so.
    for (let attempt = 0; attempt < 2 && !missed; attempt++) {
      await page.getByRole("button", { name: attempt ? "Go again" : "Start 6 questions" }).click();
      for (let i = 1; i <= 6; i++) {
        await expect(region.getByText(`Question ${i} of 6`)).toBeVisible();
        await page.keyboard.press("1");
        const status = region.getByRole("status");
        await expect(status).toContainText(/Right\.|Not quite\./);
        if ((await status.innerText()).startsWith("Not quite.")) missed++;
        // Focus is on the next button, so Enter moves on.
        await page.keyboard.press("Enter");
      }
      await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    }
    await page.getByText(/^Look back at the/).click();
    await expect(page.getByText("Right answer", { exact: true })).toHaveCount(missed);
    await page.goto("/think");
    await expect(page.getByText("You have finished a set today.")).toBeVisible();
  });
});
