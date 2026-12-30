import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e196 has no master subject (checked: /learn/topic-of-the-day shows "No master subject chosen").
// TopicOfTheDayForm returns the setup empty state before it renders the form, so for this account the
// "New topic" form (Level, Focus, Context, instructions, "Get topic of the day") is never shown.
// Filling the form would need a master subject, which would change this shared account, so the form
// fields and the AI-backed generate button are not exercised here. No AI control is rendered in this state.

const BROAD_ID = "e2e-unknown-broad-id";
const NEW_URL = `/learn/topic-of-the-day/${BROAD_ID}/new`;

test.describe("/learn/topic-of-the-day/[id]/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e196");
  });

  test("the page loads and shows its heading without a server error or crash", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(NEW_URL);
    await expect(page.getByText("New topic").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expectHealthy(page, problems);
  });

  test("with no master subject, it shows the setup empty state and hint", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(NEW_URL);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("Choose a master subject on the Learn page.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, the topic form and its generate button are not shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(NEW_URL);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: "Get topic of the day" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reset topic form" })).toHaveCount(0);
    await expect(page.getByLabel("Level")).toHaveCount(0);
    await expect(page.getByLabel("Focus (optional)")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the sidebar still links back to the Topic of the Day list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(NEW_URL);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("link", { name: "Topic of the Day" }).first().click();
    await expect(page).toHaveURL(/\/learn\/topic-of-the-day$/);
    await expect(page.getByRole("heading", { name: "Topic of the Day", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
