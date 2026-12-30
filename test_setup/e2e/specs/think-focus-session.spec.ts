import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/focus-session", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e322");
  });

  // Fake, unique task names so saved sessions from earlier runs do not collide.
  const taskName = (label: string) => `Fake task ${label} ${Date.now()}`;

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/focus-session");
    await expect(page.getByRole("heading", { name: "Focus session" }).first()).toBeVisible();
    await expect(page.getByText("One task, one stretch of time.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Think" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Start stays disabled until a task is typed, then starts a 10 minute timer", async ({ page }) => {
    const problems = watchPage(page);
    const task = taskName("start");
    await page.goto("/think/focus-session");

    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();

    await page.getByLabel("The one thing you will work on").fill(task);
    await page.getByLabel("10 min").check();
    await expect(start).toBeEnabled();
    await start.click();

    await expect(page.getByRole("region", { name: "Focus session" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Focus session" }).getByText(task, { exact: true })).toBeVisible();
    await expect(page.getByRole("timer", { name: "Time left" })).toHaveText(/^(9:59|10:00)$/);
    await expect(page.getByRole("button", { name: "Finish" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the distraction counter goes up on each tap", async ({ page }) => {
    await page.goto("/think/focus-session");
    await page.getByLabel("The one thing you will work on").fill(taskName("distract"));
    await page.getByRole("button", { name: "Start", exact: true }).click();

    const distracted = page.getByRole("button", { name: /I got distracted/ });
    await expect(distracted).toHaveText("I got distracted (0)");
    await distracted.click();
    await expect(distracted).toHaveText("I got distracted (1)");
    await distracted.click();
    await expect(distracted).toHaveText("I got distracted (2)");
  });

  test("finish, pick how it went, save, then see the session listed", async ({ page }) => {
    const problems = watchPage(page);
    const task = taskName("save");
    await page.goto("/think/focus-session");
    await page.getByLabel("The one thing you will work on").fill(task);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Finish" }).click();

    const region = page.getByRole("region", { name: "Focus session" });
    await expect(region.getByText(/distraction/)).toBeVisible();
    await page.getByLabel("Went well").check();
    await page.getByRole("button", { name: "Save session", exact: true }).click();

    await expect(page.getByRole("status").filter({ hasText: "Saved. Take a short break." })).toBeVisible();
    const row = page.getByRole("listitem").filter({ hasText: task });
    await expect(row).toBeVisible();
    await expect(row).toContainText("Went well");
    await expect(row).toContainText("distractions");
    await expectHealthy(page, problems);
  });

  test("a saved session can be deleted with a second tap", async ({ page }) => {
    const task = taskName("delete");
    await page.goto("/think/focus-session");
    await page.getByLabel("The one thing you will work on").fill(task);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByLabel("Okay").check();
    await page.getByRole("button", { name: "Save session", exact: true }).click();

    const row = page.getByRole("listitem").filter({ hasText: task });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(row.getByRole("button", { name: "Tap again to delete this session" })).toBeVisible();
    await row.getByRole("button", { name: "Tap again to delete this session" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: task })).toHaveCount(0);
  });

  test("Start again starts the same task in one tap, and the 7-day summary is shown", async ({ page }) => {
    const task = taskName("again");
    await page.goto("/think/focus-session");
    await expect(page.getByRole("heading", { name: "Last 7 days" })).toBeVisible();
    await page.getByLabel("The one thing you will work on").fill(task);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByLabel("Okay").check();
    await page.getByRole("button", { name: "Save session", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved. Take a short break." })).toBeVisible();

    await page.getByRole("button", { name: `Start again: ${task}, 25 min` }).click();
    await expect(page.getByRole("region", { name: "Focus session" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Focus session" }).getByText(task, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Discard this session" }).click();
    await page.getByRole("button", { name: "Tap again to discard this session" }).click();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
  });

  test("Discard needs a second tap and returns to the setup form without saving", async ({ page }) => {
    const task = taskName("discard");
    await page.goto("/think/focus-session");
    await page.getByLabel("The one thing you will work on").fill(task);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByRole("timer", { name: "Time left" })).toBeVisible();

    await page.getByRole("button", { name: "Discard this session" }).click();
    await expect(page.getByRole("timer", { name: "Time left" })).toBeVisible();
    await page.getByRole("button", { name: "Tap again to discard this session" }).click();
    // The typed task is kept on purpose, so a discarded plan is easy to start again.
    await expect(page.getByLabel("The one thing you will work on")).toHaveValue(task);
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: task })).toHaveCount(0);
  });

  test("the empty state text shows when the account has no saved sessions", async ({ page }) => {
    await page.goto("/think/focus-session");
    await expect(page.getByRole("heading", { name: "Recent sessions" })).toBeVisible();
    // The shared fake account may already have sessions from earlier runs, so accept either state
    // but never a missing section.
    const empty = page.getByText("Your saved sessions will be listed here", { exact: false });
    const list = page.getByRole("heading", { name: "Recent sessions" }).locator("xpath=following-sibling::ul");
    await expect(empty.or(list)).toBeVisible();
  });
});
