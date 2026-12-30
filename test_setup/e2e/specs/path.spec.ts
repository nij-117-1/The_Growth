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

  test("first run: shows the start steps and a button to set the goal", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await expect(page.getByRole("heading", { name: "Start with your goal" })).toBeVisible();
    await expect(page.getByText("Add the stages between here and there on your path map.")).toBeVisible();
    const set = page.getByRole("link", { name: "Set my goal" });
    await expect(set).toBeVisible();
    await expect(set).toHaveAttribute("href", "/start");
    await expectHealthy(page, problems);
  });

  test("Set my goal opens the goal form without calling the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path");
    await page.getByRole("link", { name: "Set my goal" }).click();
    await expect(page).toHaveURL(/\/start/);
    await expect(page.getByRole("heading", { name: "Start here", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save my goal" })).toBeEnabled();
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
