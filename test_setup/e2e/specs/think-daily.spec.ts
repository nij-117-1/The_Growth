import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/daily", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e319");
  });

  test("the page loads and shows its heading, blurb and breadcrumb", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/daily");
    await expect(page.getByRole("heading", { name: "Daily Mix" })).toBeVisible();
    await expect(page.getByText("A short set across all four skills.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toHaveAttribute("href", "/think");
    await expectHealthy(page, problems);
  });

  test("first run shows the four skills, the start button and both mode options unticked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/daily");
    for (const name of ["Pattern and logic", "Spatial", "Number sense", "Focus and memory"]) {
      await expect(page.locator("dt", { hasText: name })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Start 8 questions" })).toBeEnabled();
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("timed mode and untimed memory can be ticked before starting", async ({ page }) => {
    await page.goto("/think/daily");
    const timed = page.getByRole("checkbox", { name: /Timed mode/ });
    const untimed = page.getByRole("checkbox", { name: /No time limit on memory questions/ });
    await timed.check();
    await untimed.check();
    await expect(timed).toBeChecked();
    await expect(untimed).toBeChecked();
    await timed.uncheck();
    await expect(timed).not.toBeChecked();
  });

  test("starting shows question 1 of 8 with a skill and level", async ({ page }) => {
    await page.goto("/think/daily");
    await page.getByRole("button", { name: "Start 8 questions" }).click();
    const section = page.getByRole("region", { name: "Question" });
    await expect(section.getByText(/Question 1 of 8 · .+ · level \d+/)).toBeVisible();
  });

  test("a full session runs through 8 questions and shows a result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/daily");
    await page.getByRole("button", { name: "Start 8 questions" }).click();
    const section = page.getByRole("region", { name: "Question" });

    for (let i = 1; i <= 8; i++) {
      await expect(section.getByText(`Question ${i} of 8`)).toBeVisible({ timeout: 15_000 });
      const hide = section.getByRole("button", { name: "Hide and answer" });
      const digits = section.getByLabel("Your digits");
      const options = section.getByRole("listitem").getByRole("button");
      await expect(hide.or(digits).or(options.first())).toBeVisible({ timeout: 15_000 });

      // Memory questions show a figure first. Hide it, or let its timer do so.
      if (await hide.isVisible()) await hide.click();
      await expect(digits.or(options.first())).toBeVisible({ timeout: 15_000 });

      if (await digits.isVisible()) {
        // Typed recall: any digits are checked by code. A wrong answer is fine for this check.
        await digits.fill("0");
        await section.getByRole("button", { name: "Check" }).click();
      } else {
        await options.first().click();
      }
      await expect(section.getByRole("status")).toContainText(/Right\.|Not quite\./);
      await section.getByRole("button", { name: i < 8 ? "Next question" : "See result" }).click();
    }

    await expect(page.getByText(/^Done: \d+ of 8 right\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeEnabled();
    await expect(page.getByText("Your latest result could not be saved")).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
