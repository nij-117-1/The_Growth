import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e193 has no master subject. Without one, the list shows only the empty state
// "No master subject chosen" and no "Add broader topic" button, Today panel, or topic cards.
// Adding a broader topic needs a master subject, so that flow is not covered here; this account
// is not changed by these tests. No AI-backed control is rendered in this state.

test.describe("/learn/topic-of-the-day", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e193");
  });

  test("the page loads and shows its heading and intro", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/topic-of-the-day");
    await expect(page.getByRole("heading", { name: "Topic of the Day", level: 1 })).toBeVisible();
    await expect(page.getByText("A daily habit: one focused topic name to research today.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, it shows the setup empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/topic-of-the-day");
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("Choose a master subject on the Learn page.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("without a subject, no broader topic, today, or add controls are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/topic-of-the-day");
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("heading", { name: "Your areas", level: 2 })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Today", level: 2 })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add broader topic" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get today's topic" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Topic of the Day entry in the sidebar opens this page", async ({ page }) => {
    const problems = watchPage(page);
    // /learn is the app index without the sidebar tree, so start from a Learn sub-page that has it.
    await page.goto("/learn/pareto-topics");
    await page.getByRole("link", { name: "Topic of the Day" }).first().click();
    await expect(page).toHaveURL(/\/learn\/topic-of-the-day$/);
    await expect(page.getByRole("heading", { name: "Topic of the Day", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
