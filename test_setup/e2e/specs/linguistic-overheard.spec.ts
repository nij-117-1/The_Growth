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

  test("the place chips offer every place, with Any place chosen first", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    const group = page.getByRole("group", { name: "Where are you?" });
    await expect(group).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("radio", { name: "Any place", exact: true })).toBeChecked();
    for (const label of ["Meeting people", "Bus and train", "Café and restaurant", "Shop and market", "Doctor and pharmacy", "Emergencies"]) {
      await expect(page.getByRole("radio", { name: label, exact: true })).toBeVisible();
    }
    await page.getByRole("radio", { name: "Bus and train", exact: true }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Bus and train", exact: true })).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the empty state gives a real example of what is overheard", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/overheard");
    // Rendered twice (under the form on phones, in the result column on desktop): check the one on screen.
    await expect(page.locator("p:visible", { hasText: "Nothing to hear yet" })).toBeVisible({ timeout: 20_000 });
    // The example is in the result column on desktop and under the form on phones: check the one on screen.
    await expect(page.locator("blockquote:visible", { hasText: "platform 6, not platform 4" })).toBeVisible();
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
