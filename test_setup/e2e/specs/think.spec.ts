import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e311");
  });

  test("the page loads and shows its heading and tagline", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think");
    await expect(page.getByRole("heading", { name: "Think", exact: true })).toBeVisible();
    await expect(page.getByText("Train logic, patterns, focus and judgement.").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the Daily Mix with a start button and the four skill drills", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think");
    await expect(page.getByRole("heading", { name: "Daily Mix", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^(Start today's mix|Do another mix)$/ })).toHaveAttribute("href", "/think/daily");
    for (const title of ["Pattern and Logic", "Spatial Trainer", "Number Sense", "Focus and Memory"]) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", /^\/think\//);
    }
    await expectHealthy(page, problems);
  });

  test("each skill drill shows its progress line", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think");
    // Either "Not tried yet" (first run) or "Level N of MAX · x of last y right" (after practice).
    const progressLine = /(Not tried yet|Level \d+ of \d+ · \d+ of last \d+ right)/;
    const card = page.getByRole("link", { name: /^Number Sense Mental maths/ });
    await expect(card).toContainText(progressLine);
    await expectHealthy(page, problems);
  });

  test("the extra tools are grouped under their headings", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think");
    for (const group of ["Learn and apply", "Reason it out", "More practice tools"]) {
      await expect(page.getByRole("heading", { name: group, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: /^Bias Trainer Spot/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Case File Work out/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Guess Game Find/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("opening a drill card navigates to that drill", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think");
    await page.getByRole("link", { name: /^Bias Trainer Spot/ }).click();
    await expect(page).toHaveURL(/\/think\/bias$/);
    await expect(page.getByRole("link", { name: /← Think/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link on a drill returns to the Think hub", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await page.getByRole("link", { name: /← Think/ }).click();
    await expect(page).toHaveURL(/\/think$/);
    await expect(page.getByRole("heading", { name: "Think", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
