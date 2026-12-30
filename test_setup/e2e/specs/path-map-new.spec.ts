import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const GENERAL_EXAMPLE = "For example: Become a great teacher, chef or engineer";
const MEDICINE_EXAMPLE = "For example: Become a heart surgeon";
const NEEDS_GOAL = "Add your goal and your field first.";
/** The fake goal the starter-template test creates. Paths with this goal are removed by cleanup. */
const TEST_GOAL = "Bake good sourdough bread";

/**
 * Deletes every path on the account whose goal is TEST_GOAL, using the app's own
 * "Delete this path" control (two taps). Switches to a matching path first when it is not the active one.
 */
async function removeTestPaths(page: import("@playwright/test").Page): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await page.goto("/path/map");
    await expect(page.getByRole("heading", { name: "Path map", exact: true })).toBeVisible();
    const active = page.getByRole("heading", { name: TEST_GOAL, exact: true });
    if (!(await active.count())) {
      const other = page.getByRole("button", { name: TEST_GOAL, exact: false });
      if (!(await other.count())) return;
      await other.first().click();
      await expect(page.getByRole("heading", { name: TEST_GOAL, exact: true })).toBeVisible({ timeout: 20_000 });
    }
    await page.getByRole("button", { name: "Delete this path", exact: true }).click();
    await page.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.getByText("Path deleted.", { exact: true })).toBeVisible({ timeout: 20_000 });
  }
  throw new Error("Could not remove the test paths after 10 attempts.");
}

test.describe("/path/map/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e237");
  });

  test("the page loads and shows its heading and the setup form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await expect(page.getByRole("heading", { name: "New path", exact: true })).toBeVisible();
    await expect(page.getByText("Your other paths stay as they are.")).toBeVisible();
    await expect(page.getByLabel("Your goal")).toBeVisible();
    await expect(page.getByLabel("Your field")).toBeVisible();
    await expect(page.getByLabel("Where are you now?")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("offers the three field kinds, with Any other field chosen by default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await expect(page.getByLabel("Medicine and health care")).toBeVisible();
    await expect(page.getByLabel("Sport and fitness")).toBeVisible();
    await expect(page.getByLabel("Any other field")).toBeChecked();
    await expect(page.getByPlaceholder(GENERAL_EXAMPLE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("changing the field kind changes the goal example", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await page.getByLabel("Medicine and health care").check();
    await expect(page.getByLabel("Medicine and health care")).toBeChecked();
    await expect(page.getByPlaceholder(MEDICINE_EXAMPLE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example chip fills the goal and field for the chosen kind, without creating anything", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Medicine and health care").check();
    await page.getByRole("button", { name: "Become a heart surgeon", exact: true }).click();
    await expect(page.getByLabel("Your goal")).toHaveValue("Become a heart surgeon");
    await expect(page.getByLabel("Your field")).toHaveValue("Medicine");
    // Nothing is created: the page stays on the form.
    await expect(page).toHaveURL(/\/path\/map\/new$/);
    await expectHealthy(page, problems);
  });

  test("submitting with no goal or field shows the required messages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    // Validation stops before any AI call, so the starter-template button is safe to press here.
    await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
    await expect(page.getByRole("alert").filter({ hasText: NEEDS_GOAL })).toBeVisible();
    await expect(page.getByText("Fill in this answer.")).toHaveCount(2);
    await expectHealthy(page, problems);
  });

  test("a starter template creates the path and opens it on the path map", async ({ page }) => {
    // Remove leftovers from an earlier run first, so the account does not grow toward the 10-path cap.
    await removeTestPaths(page);
    try {
      const problems = watchPage(page);
      await page.goto("/path/map/new");
      await page.getByLabel("Your goal").fill(TEST_GOAL);
      await page.getByLabel("Your field").fill("Baking");
      await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
      await expect(page).toHaveURL(/\/path\/map$/, { timeout: 20_000 });
      await expect(page.getByRole("heading", { name: TEST_GOAL, exact: true })).toBeVisible();
      await expectHealthy(page, problems);
    } finally {
      // Delete the fake path this test created, even if an assertion above failed.
      await removeTestPaths(page);
    }
  });

  test("the AI draft button and its notice are shown, without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    const draft = page.getByRole("button", { name: "Draft my path with AI" });
    await expect(draft).toBeVisible();
    await expect(draft).toBeEnabled();
    await expect(page.getByText("Draft with AI sends your answers to the AI model", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Cancel returns to the path map", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page).toHaveURL(/\/path\/map$/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
