import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/session", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e331");
  });

  test("the page loads and shows its heading and intro", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/session");
    await expect(page.getByRole("heading", { name: "Daily brain session" })).toBeVisible();
    await expect(page.getByText("Three short steps, about 15 minutes. Missed a day? Just carry on.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists the three steps and a start button for the next one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/session");
    const list = page.getByRole("list");
    await expect(list.getByRole("link", { name: /Review what is due/ })).toBeVisible();
    await expect(list.getByRole("link", { name: /One memory exercise/ })).toBeVisible();
    await expect(list.getByRole("link", { name: /One thinking drill/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Start: / })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the step links point at the right practice pages", async ({ page }) => {
    await page.goto("/think/session");
    const list = page.getByRole("list");
    await expect(list.getByRole("link", { name: /Review what is due/ })).toHaveAttribute("href", "/remember/memory-revision");
    await expect(list.getByRole("link", { name: /One memory exercise/ })).toHaveAttribute("href", "/remember/memory");
    await expect(list.getByRole("link", { name: /One thinking drill/ })).toHaveAttribute("href", "/think/daily");
  });

  test("clicking the thinking drill step opens the daily mix", async ({ page }) => {
    await page.goto("/think/session");
    await page.getByRole("list").getByRole("link", { name: /One thinking drill/ }).click();
    await expect(page).toHaveURL(/\/think\/daily$/);
    await expect(page.getByRole("heading", { name: "Daily Mix" })).toBeVisible();
  });

  test("a first-run user sees the steps with no finished marks on the thinking drill", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/session");
    // A brand-new user has not done a thinking set today, so that step must not be marked done.
    await expect(page.getByRole("listitem").filter({ hasText: "One thinking drill" })).not.toContainText("Done.");
    await expectHealthy(page, problems);
  });
});
