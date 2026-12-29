import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Creating a task set calls an AI model, so this spec cannot make a real set without a model.
// It covers the not-found state for an id that has no saved set, which is what a user sees
// for a missing or someone else's set.
const MISSING_ID = "e2e-missing-task-set-0001";

test.describe("/communicate/confidence-builder/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e048");
  });

  test("the page loads and shows the not-found state for a missing set", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/communicate/confidence-builder/${MISSING_ID}`);
    await expect(page.getByText("This task set could not be found")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to Confidence Builder", async ({ page }) => {
    await page.goto(`/communicate/confidence-builder/${MISSING_ID}`);
    const back = page.getByRole("link", { name: "Back to task sets" });
    await expect(back).toBeVisible();
    await back.click();
    await expect(page).toHaveURL(/\/communicate\/confidence-builder\/?$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Confidence Builder" }).first()).toBeVisible();
  });

  test("the not-found state does not show task controls", async ({ page }) => {
    await page.goto(`/communicate/confidence-builder/${MISSING_ID}`);
    await expect(page.getByText("This task set could not be found")).toBeVisible();
    await expect(page.getByRole("button", { name: /Start this task/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get different tasks" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Delete set" })).toHaveCount(0);
  });

  test("an id with unusual characters shows the same not-found state without crashing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/communicate/confidence-builder/${encodeURIComponent("../odd id %20")}`);
    await expect(page.getByText("This task set could not be found")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
