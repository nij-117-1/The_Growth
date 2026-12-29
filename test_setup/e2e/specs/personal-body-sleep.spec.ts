import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/body/sleep", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e241");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    await expect(page.getByRole("heading", { name: "Sleep", exact: true })).toBeVisible();
    await expect(page.getByText(/Regular times help most\./)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the log, trend, bedtime and experiment sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    await expect(page.getByRole("heading", { name: "Log a night" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Last 4 weeks" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bedtime and wind-down" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This week's experiment" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save night" })).toBeEnabled();
    // Empty or first-run state: depends on seeded nights, so accept either wording.
    await expect(
      page.getByText(/Log a night and your weekly average appears here|No nights|h on \d+ nights?/).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("logging a night shows the hours and lists it under Your nights", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    const date = await page.getByLabel("Morning of").inputValue();
    await page.getByLabel("Went to bed").fill("23:00");
    await page.getByLabel("Woke up").fill("07:00");
    await page.getByLabel("How it felt").selectOption("4");
    await page.getByRole("button", { name: "Save night" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved: 8 hours." })).toBeVisible();
    await page.getByText("Your nights", { exact: true }).click();
    await expect(page.getByText(`${date}: 23:00 to 07:00, 8 h`)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a target bedtime offers a wind-down calendar reminder 30 minutes earlier", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    const bedtime = page.getByLabel("Target bedtime (optional)");
    await bedtime.fill("22:30");
    await bedtime.blur();
    await expect(page.getByRole("button", { name: "Calendar reminder at 22:00" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the wind-down checklist items can be ticked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    const screens = page.getByRole("checkbox", { name: "Screens away" });
    await expect(screens).toBeVisible();
    await screens.check();
    await expect(screens).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("starting an experiment and ticking tonight counts a night", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/sleep");
    const start = page.getByRole("button", { name: "No phone in bed" });
    const undo = page.getByRole("button", { name: "Undo tonight" });
    const tonight = page.getByRole("button", { name: "I did it tonight" });
    const end = page.getByRole("button", { name: "End experiment" });
    // Start from a known state: if an experiment is already running, end it first.
    if (await end.isVisible()) {
      await end.click();
      await expect(page.getByText("Tap again to end it")).toBeVisible();
      await end.click();
    }
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.getByText("No phone in bed", { exact: true })).toBeVisible();
    await expect(tonight).toBeVisible();
    await tonight.click();
    await expect(undo).toBeVisible();
    await expect(page.getByText(/1 of 5 nights, since/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
