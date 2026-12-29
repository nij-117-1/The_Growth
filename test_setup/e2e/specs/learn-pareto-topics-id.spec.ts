import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A topic-list id that the fake account does not own. The page must show "List not found".
const MISSING_ID = "e2e-missing-list-0000";

test.describe("/learn/pareto-topics/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e177");
  });

  test("an unknown list shows the not-found screen without errors", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/pareto-topics/${MISSING_ID}`);
    await expect(page.getByRole("heading", { name: "List not found" })).toBeVisible();
    await expect(page.getByText("It may have been deleted.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the not-found screen links back to all topic lists", async ({ page }) => {
    await page.goto(`/learn/pareto-topics/${MISSING_ID}`);
    await page.getByRole("link", { name: "All topic lists" }).click();
    await expect(page).toHaveURL(/\/learn\/pareto-topics\/?$/);
  });
});
