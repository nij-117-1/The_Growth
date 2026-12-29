import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /learn/roadmap?tool=daily-plan opens the Daily Plan tab of the Plan page. The Daily Plan and
// What To Do Now submit buttons call an AI model, so these tests never click "Generate Daily Plan"
// or "Get next actions". They check the tabs, the form fields, the empty state and that typed text
// is kept as a draft.
test.describe("/learn/roadmap?tool=daily-plan", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e184");
  });

  test("the page loads on the Roadmaps tab with its heading and all three tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap");
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Roadmaps" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Daily Plan" })).toHaveAttribute("aria-selected", "false");
    await expect(page.getByRole("tab", { name: "What To Do Now" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Daily Plan tab opens from its tab and shows the planning form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap");
    await page.getByRole("tab", { name: "Daily Plan" }).click();
    await expect(page).toHaveURL(/[?&]tool=daily-plan/);
    await expect(page.getByRole("tab", { name: "Daily Plan" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Daily Study Plan" })).toBeVisible();
    await expect(page.getByLabel("Master Topic")).toBeVisible();
    await expect(page.getByLabel("Time today")).toBeVisible();
    await expect(page.getByLabel("Your Level")).toBeVisible();
    await expect(page.getByLabel("Target Mastery")).toBeVisible();
    await expect(page.getByLabel("Learning Focus")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a deep link to ?tool=daily-plan selects the Daily Plan tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap?tool=daily-plan");
    await expect(page.getByRole("tab", { name: "Daily Plan" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Roadmaps" })).toHaveAttribute("aria-selected", "false");
    await expect(page.getByLabel("Master Topic")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Daily Plan form defaults to 1 hour and its generate button is shown but not run", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=daily-plan");
    await expect(page.getByLabel("Time today")).toContainText("1 hour");
    const generate = page.getByRole("button", { name: "Generate Daily Plan" });
    await expect(generate).toBeVisible();
    await expect(generate).toBeEnabled();
    await expect(page.getByText("Your entries are sent to an AI model.")).toBeVisible();
  });

  test("a typed master topic is kept as a draft after reloading the page", async ({ page }) => {
    const problems = watchPage(page);
    const topic = "Sample Topic Gardening Basics";
    await page.goto("/learn/roadmap?tool=daily-plan");
    await page.getByLabel("Master Topic").fill(topic);
    await expect(page.getByLabel("Master Topic")).toHaveValue(topic);
    // The draft is written a moment after typing (debounced, and to the account when signed in).
    // Wait for the save indicator before reloading, so the reload does not race the save.
    await expect(
      page.getByText(/Saved to your account|Draft saved locally|Saved on this device only/).first()
    ).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByLabel("Master Topic")).toHaveValue(topic, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("the empty state explains the daily plan when no plan has been made yet", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=daily-plan");
    const emptyState = page.getByText("No plan yet", { exact: true });
    test.skip((await emptyState.count()) === 0, "account already has a daily plan, so the empty state is not shown");
    await expect(page.getByText("Try the topic \"React component design\" with 1 hour available.")).toBeVisible();
  });

  test("the What To Do Now tab opens and shows its goals field with the next-actions button not run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap");
    await page.getByRole("tab", { name: "What To Do Now" }).click();
    await expect(page).toHaveURL(/[?&]tool=now/);
    await expect(page.getByRole("tab", { name: "What To Do Now" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel(/Goals/)).toBeVisible();
    await expect(page.getByLabel(/Current situation/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
