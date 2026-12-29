import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/path", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e232");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await expect(page.getByRole("heading", { name: "Today's Training", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run: shows the start steps and a button to make a path", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await expect(page.getByRole("heading", { name: "Start with your goal" })).toBeVisible();
    await expect(page.getByText("See the stages between here and there.")).toBeVisible();
    const make = page.getByRole("link", { name: "Make my path" });
    await expect(make).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Make my path opens the path map setup without calling the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await page.getByRole("link", { name: "Make my path" }).click();
    await expect(page).toHaveURL(/\/path\/map/);
    await expect(page.getByRole("heading", { name: "Path map", level: 1 })).toBeVisible();
    // The AI draft button is shown and enabled, but not clicked (it calls the model).
    await expect(page.getByRole("button", { name: "Draft my path with AI" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Use a starter template (no AI)" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first run hides the Also today links, which need an active path", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await expect(page.getByRole("heading", { name: "Start with your goal" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Also today" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Where you are" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the first-run intro text is shown under the heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await expect(page.getByText("From where you are now to the top of your field, one day at a time.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
