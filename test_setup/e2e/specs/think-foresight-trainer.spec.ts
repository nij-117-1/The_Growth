import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";


/** With one session the form opens at once; with several, the picker shows first and a new one is started. */
async function openSetupForm(page: Page): Promise<void> {
  await page.goto("/think/foresight-trainer");
  const situation = page.getByLabel("Your situation (optional)");
  const newSession = page.getByRole("button", { name: "New session", exact: true }).first();
  await expect(situation.or(newSession).first()).toBeVisible({ timeout: 15_000 });
  if (await newSession.isVisible()) await newSession.click();
  await expect(situation).toBeVisible({ timeout: 15_000 });
  await page.waitForLoadState("networkidle");
}

test.describe("/think/foresight-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e323");
  });

  test("the page loads and shows its heading and intro text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/foresight-trainer");
    await expect(page.getByRole("heading", { name: "Foresight Trainer", exact: true })).toBeVisible();
    await expect(page.getByText(/Practise seeing consequences before they happen/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup form shows the situation field, and the start button is shown and enabled without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await openSetupForm(page);
    const situation = page.getByLabel("Your situation (optional)");
    await expect(situation).toBeVisible();
    await expect(situation).toHaveValue("");
    await expect(situation).toHaveAttribute("placeholder", /I lead a small team/);
    // Not clicked: starting a scenario calls the AI model.
    await expect(page.getByRole("button", { name: "Start scenario", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start scenario", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the situation field accepts typed text", async ({ page }) => {
    const problems = watchPage(page);
    await openSetupForm(page);
    const situation = page.getByLabel("Your situation (optional)");
    await expect(situation).toBeVisible();
    await situation.fill("Invented Team Lead must choose between two fake launch dates.");
    await expect(situation).toHaveValue("Invented Team Lead must choose between two fake launch dates.");
    await expectHealthy(page, problems);
  });

  test("the Options section opens to show the skill, role, setting, length, difficulty and stakes with Random defaults", async ({ page }) => {
    const problems = watchPage(page);
    await openSetupForm(page);
    const options = page.getByRole("button", { name: /^Options/ });
    await expect(options).toBeVisible();
    await options.click();
    await expect(page.getByText("Skill, role, setting, difficulty and length. Random unless you change them.")).toBeVisible();
    await expect(page.getByLabel("Difficulty")).toBeVisible();
    await expect(page.getByLabel("Stakes")).toBeVisible();
    await expect(page.getByLabel("Length")).toBeVisible();
    await expect(page.getByLabel("Length")).toContainText("Random (3 to 6)");
    await expect(page.getByLabel("Custom instructions (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no finished scenarios, the progress card is not shown", async ({ page }) => {
    const problems = watchPage(page);
    await openSetupForm(page);
    await expect(page.getByText("Your progress in this session")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Clear finished scenarios" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an example fills the situation field without starting a scenario", async ({ page }) => {
    const problems = watchPage(page);
    await openSetupForm(page);
    await page.getByRole("button", { name: "Price rise", exact: true }).click();
    await expect(page.getByLabel("Your situation (optional)")).toHaveValue(/raise prices/);
    await expect(page.getByRole("list", { name: "How a scene works" })).toContainText("Tick what you saw coming");
    await expectHealthy(page, problems);
  });
});
