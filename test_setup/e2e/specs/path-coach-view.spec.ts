import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const NO_ACCESS = "You cannot see this path. The invitation may have ended.";

test.describe("/path/coach/view", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e234");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach/view");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("without a learner and path, it shows the no-access message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach/view");
    const alert = page.getByRole("alert").filter({ hasText: NO_ACCESS });
    await expect(alert).toBeVisible();
    await expect(alert.getByRole("heading", { name: NO_ACCESS })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown learner and path show the no-access message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach/view?learner=fake-learner-404&path=fake-path-404");
    await expect(page.getByRole("heading", { name: NO_ACCESS })).toBeVisible();
    await expect(page.getByText("You are coaching")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an invalid learner name shows the no-access message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach/view?learner=bad%20name!&path=fake-path-404");
    await expect(page.getByRole("heading", { name: NO_ACCESS })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to the Coach circle page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach/view");
    // The page's own back button (the breadcrumb and sidebar also link to Coach circle).
    await page.locator('main a[data-slot="button"][href="/path/coach"]').click();
    await expect(page).toHaveURL(/\/path\/coach(\?|$)/);
    await expectHealthy(page, problems);
  });
});
