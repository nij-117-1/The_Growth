import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e194 has no master subject (checked: /learn/topic-of-the-day shows "No master subject chosen").
// BroadTopicView checks for the active subject before it looks up the broader topic, so every
// /learn/topic-of-the-day/<id> URL shows the same setup empty state for this account. The populated
// views (topic cards, "Select", "New topic", "Broader topic not found") need a master subject and
// are not reachable without changing this shared account, so they are not covered here.
// No AI-backed control is rendered in this state.

const BROAD_ID = "e2e-unknown-broad-id";

test.describe("/learn/topic-of-the-day/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e194");
  });

  test("the page loads without a server error or crash", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expectHealthy(page, problems);
  });

  test("with no master subject, it shows the setup empty state and hint", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("Choose a master subject on the Learn page.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, no topic cards or topic actions are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: "Select topics" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "New topic" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Delete selected" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Open topic / })).toHaveCount(0);
    await expect(page.getByText("No topics yet")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the sidebar still links back to the Topic of the Day list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("link", { name: "Topic of the Day" }).first().click();
    await expect(page).toHaveURL(/\/learn\/topic-of-the-day$/);
    await expect(page.getByRole("heading", { name: "Topic of the Day", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
