import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/log", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e256");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /^(Activity log|Quest log)$/ })).toBeVisible();
    await expect(page.getByText("Private to your account.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("classic view shows the period totals and effort by area", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log");
    const view = page.getByRole("form", { name: "View style" });
    await expect(view.getByRole("button", { name: "Classic" })).toHaveAttribute("aria-pressed", "true");
    const totals = page.locator("dl").first();
    await expect(totals.getByText("Today", { exact: true })).toBeVisible();
    await expect(totals.getByText("Last 7 days", { exact: true })).toBeVisible();
    await expect(totals.getByText("Last 30 days", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Effort by area, last 30 days" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("switching to Quest view shows level and daily quests, then back to Classic", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log");
    const view = page.getByRole("form", { name: "View style" });

    await view.getByRole("button", { name: "Quest" }).click();
    await expect(page.getByRole("heading", { name: "Quest log" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Level \d+$/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Daily quests" })).toBeVisible();
    await expect(view.getByRole("button", { name: "Quest" })).toHaveAttribute("aria-pressed", "true");

    await view.getByRole("button", { name: "Classic" }).click();
    await expect(page.getByRole("heading", { name: "Activity log" })).toBeVisible();
    await expect(view.getByRole("button", { name: "Classic" })).toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("the summary compares with the week before, and the timeline groups by day", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log");
    const calendar = page.getByRole("heading", { name: "Last 12 weeks" });
    await expect(calendar.or(page.getByRole("heading", { name: "Nothing logged yet" }))).toBeVisible();
    if (await calendar.isVisible()) {
      await expect(page.getByText(/The 7 days before that: \d+ completed\./)).toBeVisible();
      await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();
      await expect(page.locator("h3 time").first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("a filter with no matches offers to clear the filters", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log?source=gym&area=life");
    const timeline = page.getByRole("heading", { name: "Timeline" });
    if (await timeline.isVisible()) {
      const empty = page.getByText("Nothing matches these filters.");
      if (await empty.isVisible()) {
        await expect(page.getByRole("link", { name: "Clear filters" })).toHaveAttribute("href", "/personal/log");
      }
    }
    await expectHealthy(page, problems);
  });

  test("the empty state tells a new user what to do", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/log");
    const empty = page.getByRole("heading", { name: "Nothing logged yet" });
    await expect(empty.or(page.getByRole("heading", { name: "Last 12 weeks" }))).toBeVisible();
    if (await empty.isVisible()) {
      await expect(page.getByRole("link", { name: "See today's list" })).toHaveAttribute("href", "/dashboard");
    }
    await expectHealthy(page, problems);
  });
});
