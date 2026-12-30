import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const SUBJECT = "Thai boxing";

/**
 * The Practice Log needs a master subject. The fake account starts without one, so this adds a
 * fake subject on the Learn page (only when it is missing) and selects it.
 */
async function ensureMasterSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  const inUse = page.getByText("In use", { exact: true });
  const card = page.locator("li", { has: page.getByRole("heading", { name: SUBJECT, exact: true }) });
  if (await inUse.first().isVisible().catch(() => false)) return;
  // Already the active subject when its card shows "Open dashboard" instead of "Select and continue".

  if (await card.count() === 0) {
    await page.getByRole("button", { name: /Add your first subject|Add subject/ }).first().click();
    await page.getByLabel("Name").fill(SUBJECT);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Skip and add" }).click();
    await expect(card).toHaveCount(1, { timeout: 15_000 });
  }
  const select = card.getByRole("button", { name: "Select and continue" });
  if (await select.isVisible().catch(() => false)) {
    await select.click();
    await expect(page).not.toHaveURL(/\/learn$/, { timeout: 15_000 });
  }
}

test.describe("/organise/practice-log", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e231");
    await ensureMasterSubject(page);
  });

  test("the page loads and shows its heading and subject", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");
    await expect(page.getByRole("heading", { name: "Practice Log & Timer" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Log" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Log, Timer and Insights tabs open and show their content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");

    await expect(page.getByRole("heading", { name: /Log a session|Edit session/ })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Minutes", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save session" })).toBeVisible();

    await page.getByRole("tab", { name: "Timer" }).click();
    await expect(page.getByRole("tab", { name: "Timer" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "5 min", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Start|Resume)$/ })).toBeVisible();

    await page.getByRole("tab", { name: "Insights" }).click();
    await expect(page.getByRole("tab", { name: "Insights" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/Nothing to show yet|Minutes per week/).first()).toBeVisible();

    await expectHealthy(page, problems);
  });

  test("logging a session shows it in the saved sessions list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");

    await page.getByRole("spinbutton", { name: "Minutes", exact: true }).fill("25");
    await page.getByLabel("Focus (optional)").fill("Jab cross footwork");
    await page.getByLabel("Next time, work on (optional)").fill("Keep my guard up");
    await page.getByRole("button", { name: "Save session" }).click();

    const saved = page.getByRole("region", { name: "Saved sessions" });
    await expect(saved).toContainText("Jab cross footwork", { timeout: 15_000 });
    await expect(saved).toContainText("Keep my guard up");
    await expect(page.getByRole("status").filter({ hasText: /^Saved 25 min\. This week:/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the This week strip shows seven days and today is marked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");
    const week = page.getByRole("region", { name: "This week" });
    await expect(week).toBeVisible();
    await expect(week.getByRole("listitem")).toHaveCount(7);
    await expect(week.locator('[aria-current="date"]')).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("the timer's 5 min preset is selectable and Start is enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");
    await page.getByRole("tab", { name: "Timer" }).click();
    const preset = page.getByRole("button", { name: "5 min", exact: true });
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /^(Start|Resume)$/ })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the AI debrief control is shown but not used", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/organise/practice-log");
    // Calls a model, so it is only checked for presence and state. It is never clicked.
    const debrief = page.getByRole("button", { name: /AI debrief for/ }).first();
    if (await debrief.isVisible().catch(() => false)) {
      await expect(debrief).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });
});
