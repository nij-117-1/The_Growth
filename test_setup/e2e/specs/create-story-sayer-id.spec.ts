import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// This account has no stories and no master subject. Starting a story calls the AI model, so no story
// is created here. The only state this route can show without one is the not-found state.
const MISSING_ID = "e2e064-no-such-story";

test.describe("/create/story-sayer/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e064");
  });

  test("an unknown story id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/create/story-sayer/${MISSING_ID}`);
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expect(page.getByText("The page you are looking for does not exist or has been moved.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse tools" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add a topic" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the not-found page hides the story tabs and the add-topic form", async ({ page }) => {
    await page.goto(`/create/story-sayer/${MISSING_ID}`);
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Story", exact: true })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Crux sheet" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Connections" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Recall" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Add to this story" })).toHaveCount(0);
  });

  test("Browse tools on the not-found page opens the Learn page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/create/story-sayer/${MISSING_ID}`);
    await page.getByRole("link", { name: "Browse tools" }).click();
    await expect(page).toHaveURL(/\/learn/);
    await expectHealthy(page, problems);
  });
});
