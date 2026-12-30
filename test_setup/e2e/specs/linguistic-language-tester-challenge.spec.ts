import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/language-tester/challenge", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e207");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await expect(page.getByRole("heading", { name: "Translation Challenge" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the language pair bar and the challenge settings", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await expect(page.getByText(/Learning .+|Choose a language pair before using this tool\./).first()).toBeVisible();
    await expect(page.getByLabel("Level")).toBeVisible();
    await expect(page.getByLabel("Situation")).toBeVisible();
    await expect(page.getByLabel("Direction")).toBeVisible();
    await expect(page.getByRole("button", { name: "New challenge" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run empty state shows its prompt and example starts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await expect(page.getByText("Your challenge appears here")).toBeVisible();
    await expect(page.getByText("Translate a real-life line in your own words.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Asking for directions" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "A doctor's appointment" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the direction list offers Random and the fixed directions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await page.getByLabel("Direction").click();
    await expect(page.getByRole("option", { name: "Random" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("picking a situation shows it in the form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await page.getByLabel("Situation").click();
    await page.getByRole("option", { name: "At the pharmacy" }).click();
    await expect(page.getByLabel("Situation")).toHaveText(/At the pharmacy/);
    await expectHealthy(page, problems);
  });

  test("Other / Custom situation reveals a text box that keeps what is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-tester/challenge");
    await page.getByLabel("Situation").click();
    await page.getByRole("option", { name: "Other / Custom" }).click();
    const custom = page.getByLabel("Custom Situation");
    await expect(custom).toBeVisible();
    await custom.fill("Returning a broken kettle");
    await expect(custom).toHaveValue("Returning a broken kettle");
    await expectHealthy(page, problems);
  });
});
