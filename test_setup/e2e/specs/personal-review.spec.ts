import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const WEEK_LINE = /Week of (\d{4}-\d{2}-\d{2})\. Private/;

test.describe("/personal/review", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e267");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/review");
    await expect(page.getByRole("heading", { name: "Weekly Review", level: 1 })).toBeVisible();
    await expect(page.getByText(WEEK_LINE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the This week and Last week tabs switch the reviewed week", async ({ page }) => {
    await page.goto("/personal/review");
    const thisWeek = page.getByRole("link", { name: "This week" });
    const lastWeek = page.getByRole("link", { name: "Last week" });
    await expect(thisWeek).toHaveAttribute("aria-current", "page");

    const thisDate = (await page.getByText(WEEK_LINE).textContent())?.match(WEEK_LINE)?.[1];
    await lastWeek.click();
    await expect(page).toHaveURL(/\/personal\/review\?week=last/);
    await expect(lastWeek).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(WEEK_LINE)).not.toContainText(thisDate ?? "");

    await thisWeek.click();
    await expect(page).toHaveURL(/\/personal\/review\?week=this/);
    await expect(thisWeek).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(WEEK_LINE)).toContainText(thisDate ?? "");
  });

  test("the three questions save and keep their text after a reload", async ({ page }) => {
    await page.goto("/personal/review?week=this");
    await page.getByLabel("What went well?").fill("Fake test: practised three short talks");
    await page.getByLabel("What got in the way?").fill("Fake test: a late call moved study to evening");
    await page.getByLabel("One change for next week").fill("Fake test: study for 20 minutes before work");
    await page.getByRole("button", { name: /^(Save review|Update review)$/ }).click();
    await expect(page.getByText("Weekly review saved.")).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("What went well?")).toHaveValue("Fake test: practised three short talks");
    await expect(page.getByLabel("What got in the way?")).toHaveValue("Fake test: a late call moved study to evening");
    await expect(page.getByLabel("One change for next week")).toHaveValue("Fake test: study for 20 minutes before work");
    await expect(page.getByRole("button", { name: "Update review" })).toBeVisible();
  });

  test("the recap panel lists the week's activity sections", async ({ page }) => {
    await page.goto("/personal/review?week=this");
    const recap = page.getByRole("region", { name: "What happened this week" });
    await expect(recap).toBeVisible();
    await expect(recap.getByRole("link", { name: "Mind Gym" })).toBeVisible();
    await expect(recap.getByText(/Days practised: \d+ of 7|Could not load/)).toBeVisible();
    await expect(recap.getByRole("link", { name: "Milestones achieved" })).toBeVisible();
    await expect(recap.getByRole("link", { name: "Goals and promises completed" })).toBeVisible();
  });

  test("a review saved for last week can be opened and deleted from Earlier weeks", async ({ page }) => {
    await page.goto("/personal/review?week=last");
    const lastDate = (await page.getByText(WEEK_LINE).textContent())?.match(WEEK_LINE)?.[1] ?? "";
    await page.getByLabel("What went well?").fill("Fake test: last week's walk every morning");
    await page.getByRole("button", { name: /^(Save review|Update review)$/ }).click();
    await expect(page.getByText("Weekly review saved.")).toBeVisible();

    await page.goto("/personal/review?week=this");
    const earlier = page.getByRole("region", { name: "Earlier weeks" });
    const entry = earlier.locator("details", { hasText: `Week of ${lastDate}` });
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry.getByText("Fake test: last week's walk every morning")).toBeVisible();

    const remove = entry.getByRole("button", { name: "Delete" });
    await remove.click();
    await expect(entry.getByRole("button", { name: `Tap again to delete week of ${lastDate}` })).toBeVisible();
    await entry.getByRole("button", { name: `Tap again to delete week of ${lastDate}` }).click();
    await expect(earlier.locator("details", { hasText: `Week of ${lastDate}` })).toHaveCount(0);
  });

  test("Save and Update controls are present and enabled, and no AI control is shown", async ({ page }) => {
    await page.goto("/personal/review?week=this");
    await expect(page.getByRole("button", { name: /^(Save review|Update review)$/ })).toBeEnabled();
    // Scoped to the review form and recap, not the sidebar (its pin buttons match "Tasks" and "Coach").
    const form = page.locator("form").filter({ has: page.getByLabel("What went well?") });
    await expect(form.getByRole("button")).toHaveCount(1);
    await expect(form.getByRole("button", { name: /generate|ask|send|coach|explain/i })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "What happened this week" }).getByRole("button")).toHaveCount(0);
  });
});
