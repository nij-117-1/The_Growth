import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/linguistic/overheard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e212");
  });

  test("the page loads and shows its heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    await expect(page.getByRole("heading", { name: "Overheard", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Listen to an announcement or shop talk and decide what to do.", { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the place picker with Any place chosen first", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    const setting = page.getByLabel("Where are you?");
    await expect(setting).toBeVisible({ timeout: 20_000 });
    await expect(setting).toContainText("Any place");
    await setting.click();
    for (const label of ["Meeting people", "Bus and train", "Café and restaurant", "Shop and market", "Doctor and pharmacy", "Emergencies"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("the empty state explains what the listening exercise is", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    await expect(page.getByText("Nothing to hear yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("For example, a platform announcement", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("without a language pair the start button is disabled and a link to choose one is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
    // Not clicked: the button sends the place and language pair to an AI model.
    const start = page.getByRole("button", { name: "Start listening", exact: true });
    await expect(start).toBeVisible();
    await expect(start).toBeDisabled();
    await expect(page.getByText("are sent to an AI model.", { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
