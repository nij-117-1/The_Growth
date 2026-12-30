import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The page opens on the session picker. "New session" starts one, which shows the course form. */
async function openNewSession(page: Page) {
  await page.goto("/learn/course-builder");
  // Saved sessions also appear as rows named "New session ... Used ...", so the header button excludes those rows.
  await page.getByRole("button", { name: "New session", exact: true }).filter({ hasNotText: "Used" }).click();
  await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });
}

test.describe("/learn/course-builder", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e169");
  });

  test("the page loads and shows the course session picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/course-builder");
    // The session list heading is the page's h1 (set by the shared session list).
    await expect(page.getByRole("heading", { name: "Your course sessions", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "New session", exact: true }).filter({ hasNotText: "Used" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session shows the course form prefilled with the default topic", async ({ page }) => {
    await openNewSession(page);
    await expect(page.getByLabel("Topic", { exact: true })).toHaveValue("FastAPI Architecture");
    await expect(page.getByText("Expertise Level", { exact: true })).toBeVisible();
    await expect(page.getByText("Explanation Style", { exact: true })).toBeVisible();

    const create = page.getByRole("button", { name: "Create Outline & Chapter 1" });
    await expect(create).toBeVisible();
    await expect(create).toBeEnabled();
    await expect(
      page.getByText("AI-written. Your topic, level, style and chapter requests are sent to an AI model.", { exact: false }),
    ).toBeVisible();
  });

  test("a new session starts with the empty state", async ({ page }) => {
    await openNewSession(page);
    await expect(page.getByText("No course yet", { exact: true })).toBeVisible();
    await expect(page.getByText("Fill in the form to get the outline and the first chapter.", { exact: false })).toBeVisible();
    await expect(page.getByText("Example outline for “Git rebasing”, shown only as a sample:", { exact: false })).toBeVisible();
  });

  test("the topic field accepts a new topic", async ({ page }) => {
    await openNewSession(page);
    const topic = page.getByLabel("Topic", { exact: true });
    await topic.fill("Git rebasing");
    await expect(topic).toHaveValue("Git rebasing");
  });
});
