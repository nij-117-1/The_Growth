import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/topic-suggestions", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e197");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/topic-suggestions");
    await expect(page.getByRole("heading", { name: "Next Topics", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "What next?" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Break down a topic" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the What next? tab shows the suggest form and the saved list", async ({ page }) => {
    await page.goto("/learn/topic-suggestions");
    await expect(page.getByLabel("What do you want to get better at?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Suggest topics" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "My topic list" })).toBeVisible();
  });

  test("the empty list state explains how to add topics", async ({ page }) => {
    await page.goto("/learn/topic-suggestions");
    const empty = page.getByText("Your list is empty");
    const list = page.getByRole("searchbox", { name: "Search topics" });
    // Either the empty state or a populated list must appear; the seeded account decides which.
    await expect(empty.or(list)).toBeVisible();
    if (await empty.isVisible()) {
      await expect(page.getByText("Suggest topics above, then tap Add", { exact: false })).toBeVisible();
      await expect(page.getByRole("button", { name: "Cybersecurity", exact: true })).toBeVisible();
    }
  });

  test("search narrows the saved list and shows a no-match message with straight quotes", async ({ page }) => {
    await page.goto("/learn/topic-suggestions");
    const search = page.getByRole("searchbox", { name: "Search topics" });
    await expect(search.or(page.getByText("Your list is empty"))).toBeVisible();
    if (!(await search.isVisible())) return; // empty account: nothing to search, covered by the empty-state test
    await search.fill("zzq-no-such-topic");
    await expect(page.getByText('No topics match "zzq-no-such-topic".')).toBeVisible();
    await search.fill("");
    await expect(page.getByText('No topics match "zzq-no-such-topic".')).toHaveCount(0);
  });

  test("sort and search are visible when the list has topics", async ({ page }) => {
    await page.goto("/learn/topic-suggestions");
    const search = page.getByRole("searchbox", { name: "Search topics" });
    await expect(search.or(page.getByText("Your list is empty"))).toBeVisible();
    if (await search.isVisible()) {
      await expect(page.getByText("Sort", { exact: true })).toBeVisible();
    }
  });

  test("the Break down a topic tab opens and its suggest button is off until there is input", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/topic-suggestions");
    // Wait for hydration so the tab click is handled by the client router.
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: "Break down a topic" }).click();
    await expect(page.getByRole("tab", { name: "Break down a topic" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Topic to break down (optional)")).toBeVisible();
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("What you know so far (optional)")).toBeVisible();
    // Not exercised: "Suggest subtopics" / "Find more" call an AI model. Only checked as disabled.
    await expect(page.getByRole("button", { name: "Suggest subtopics" })).toBeDisabled();
    await expectHealthy(page, problems);
  });
});
