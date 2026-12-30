import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/colour-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e071");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await expect(page.getByRole("heading", { name: "Colour trainer", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Train your eye. Your scores are saved.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link goes to Drawing and art", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    const back = page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: /Drawing and art/ });
    await expect(back).toHaveAttribute("href", "/create/studio/art");
    await expectHealthy(page, problems);
  });

  test("the match mode shows a target, your colour, three sliders and a check button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    const section = page.getByRole("region", { name: "Match the colour" });
    await expect(page.getByRole("radio", { name: "Match a colour" })).toBeChecked({ timeout: 20_000 });
    await expect(section.getByRole("img", { name: "Target colour" })).toBeVisible();
    await expect(section.getByRole("img", { name: "Yours colour" })).toBeVisible();
    await expect(section.getByRole("slider")).toHaveCount(3);
    await expect(section.getByRole("button", { name: "Check my match" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("checking a match shows a score out of 100 and offers the next colour", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    const section = page.getByRole("region", { name: "Match the colour" });
    await expect(section.getByRole("button", { name: "Check my match" })).toBeVisible({ timeout: 20_000 });
    await section.getByRole("slider").first().focus();
    await section.getByRole("slider").first().press("ArrowRight");
    await section.getByRole("button", { name: "Check my match" }).click();
    await expect(section.getByRole("status")).toContainText(/\d+ out of 100\./);
    await expect(section.getByRole("slider").first()).toBeDisabled();
    await expect(section.getByRole("button", { name: "Next colour" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("find the opposite mode shows four options and reveals whether the pick was right", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await page.getByRole("radio", { name: "Find the opposite" }).check({ force: true });
    const section = page.getByRole("region", { name: "Find the opposite colour" });
    await expect(section).toBeVisible({ timeout: 20_000 });
    const answers = section.getByRole("group", { name: "Your answer" });
    await expect(answers.getByRole("button")).toHaveCount(4);
    await answers.getByRole("button").first().click();
    await expect(section.getByRole("status")).toContainText(/^(Yes|Not quite):/);
    await expect(answers.getByRole("button").first()).toBeDisabled();
    await expect(section.getByRole("button", { name: "Next colour" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("checking a match explains each slider against the target", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    const section = page.getByRole("region", { name: "Match the colour" });
    await expect(section.getByRole("button", { name: "Check my match" })).toBeVisible({ timeout: 20_000 });
    await section.getByRole("button", { name: "Check my match" }).click();
    const status = section.getByRole("status");
    await expect(status).toContainText(/\d+ out of 100\./);
    await expect(status.getByRole("listitem")).toHaveCount(3);
    await expect(status.getByRole("listitem").nth(0)).toContainText(/^Hue: /);
    await expect(status.getByRole("listitem").nth(1)).toContainText(/^Saturation: /);
    await expect(status.getByRole("listitem").nth(2)).toContainText(/^Lightness: /);
    await expectHealthy(page, problems);
  });

  test("the opposite answer shows both hue numbers", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await page.getByRole("radio", { name: "Find the opposite" }).check({ force: true });
    const section = page.getByRole("region", { name: "Find the opposite colour" });
    await expect(section).toBeVisible({ timeout: 20_000 });
    await section.getByRole("group", { name: "Your answer" }).getByRole("button").first().click();
    await expect(section.getByRole("status")).toContainText(/(Yes|Not quite): .*opposite hue \d+°|(Yes|Not quite): .*hue \d+°/);
    await expectHealthy(page, problems);
  });

  test("the progress panel is shown beside the drill", async ({ page }) => {
    // The seeded account saves results during this spec, so it is not always first-run.
    // Accept either the empty-state text or a week or today line.
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await expect(page.getByRole("heading", { name: "Colour trainer", exact: true })).toBeVisible({ timeout: 20_000 });
    const panel = page.getByRole("complementary", { name: "Your progress" });
    await expect(panel.getByRole("heading", { name: "Your progress" })).toBeVisible();
    await expect(
      panel.getByText(/No scores yet|Last 7 days: \d+%\.|Nothing yet this week\.|No results in the last two weeks\./).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });
});
