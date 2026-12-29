import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e063 has no master subject. Without one, the page shows only the "Choose a master subject"
// link: the start form (topic, style, notes, "Tell me the story") is not rendered. The form path is not
// covered here, because it needs a master subject and this account's data is not changed by these tests.
// No test clicks "Tell me the story" or any other AI-backed control.

test.describe("/create/story-sayer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e063");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/story-sayer");
    await expect(page.getByRole("heading", { name: "Story Sayer", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your stories", level: 2 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, it links to Learn and shows no start form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/story-sayer");
    const link = page.getByRole("link", { name: "Choose a master subject" });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/learn");
    await expect(page.getByRole("heading", { name: "Start a story" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Tell me the story" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Choose a master subject link opens Learn", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/story-sayer");
    await page.getByRole("link", { name: "Choose a master subject" }).click();
    await expect(page).toHaveURL(/\/learn/);
    await expectHealthy(page, problems);
  });

  test("the empty state explains what a story is for", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/story-sayer");
    await expect(page.getByText("No stories yet", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Start with FastAPI, then add Dependency Injection, Pydantic validation and async database sessions."),
    ).toBeVisible();
    await expect(page.locator('a[href^="/create/story-sayer/"]')).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
