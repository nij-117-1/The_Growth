import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e195 is a fresh account with no data directory: no master subject and no saved topics.
// The topic page therefore renders only the "No master subject chosen" empty state. Reaching the
// "Topic not found" view, Today's card, Done, Edit focus, or Delete needs a master subject and a
// saved topic, which this account does not have. Creating them needs an AI call, so they are not covered.
// This account is not changed by these tests.

const TOPIC_ID = "t-e2e-missing-topic";
const BROAD_ID = "b-e2e-missing-broad";

test.describe("/learn/topic-of-the-day/[id]/[topicId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e195");
  });

  test("the page loads without errors and shows the setup empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}/${TOPIC_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("Choose a master subject on the Learn page.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, no topic actions or reading sections are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/${BROAD_ID}/${TOPIC_ID}`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: /Delete topic/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Edit focus" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get another topic" })).toHaveCount(0);
    await expect(page.getByText("Mark done for today")).toHaveCount(0);
    await expect(page.getByText("Try it today")).toHaveCount(0);
    await expect(page.getByText("Why it matters")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the same empty state shows for any topic id, so it is not tied to one topic", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/topic-of-the-day/other-broad/other-topic`);
    await expect(page.getByText("No master subject chosen")).toBeVisible({ timeout: 60_000 });
    await expectHealthy(page, problems);
  });
});
