import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/remember/memory-revision", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e280");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision");
    await expect(page.getByRole("heading", { level: 1, name: "Spaced Revision" })).toBeVisible();
    await expect(page.getByText("Test yourself on saved sets and quiz questions just before you would forget them.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the today summary shows one of its known states", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision");
    // The headline depends on the seeded data: due items, a create-first state, or caught up.
    await expect(
      page.getByRole("heading", { name: /due today|Nothing to remember yet|You’re caught up/ }).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a due set starts a review that reveals its facts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision");
    const startReview = page.getByRole("link", { name: "Start review" });
    if ((await startReview.count()) > 0) {
      await startReview.first().click();
      await expect(page).toHaveURL(/\/remember\/memory-revision\/[^/]+$/);
      await expect(page.getByRole("heading", { level: 1, name: "Spaced Revision" })).toBeVisible();
      await page.getByRole("button", { name: "Show facts and hooks" }).click();
      await expect(page.getByRole("heading", { name: "What you are remembering" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Retention plan" })).toBeVisible();
    } else {
      await expect(page.getByRole("heading", { name: /due today|Nothing to remember yet|You’re caught up/ }).first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the quick links to create and quiz are visible and enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision");
    const createLinks = page.getByRole("link", { name: /Create mnemonics|Add questions|Start quiz|Practise early/ });
    await expect(createLinks.first()).toBeVisible();
    await expect(createLinks.first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the saved sets list shows its count line and the create link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    await expect(page.getByRole("heading", { level: 1, name: "Spaced Revision" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /saved · \d+ due for revision/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create a set" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the saved sets list shows the empty state when nothing is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    const countLine = page.getByRole("status").filter({ hasText: /saved · \d+ due for revision/ });
    await expect(countLine).toBeVisible();
    const text = (await countLine.textContent()) ?? "";
    if (text.startsWith("0 saved")) {
      await expect(page.getByText("No saved sets yet")).toBeVisible();
      const emptyCard = page.getByText("No saved sets yet").locator("xpath=..");
      await expect(emptyCard.getByRole("link", { name: "Create mnemonics" })).toBeVisible();
    } else {
      await expect(page.getByText("No saved sets yet")).toHaveCount(0);
    }
    await expectHealthy(page, problems);
  });
});
