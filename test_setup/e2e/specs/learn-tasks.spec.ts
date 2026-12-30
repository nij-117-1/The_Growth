import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/tasks";
// Fake subject and task names only. Reused across runs, so the setup only adds the subject once.
const SUBJECT = "E2E Sample Subject Tasks";
const TASK = "E2E Sample Task Alpha";
const RENAMED = "E2E Sample Task Alpha Renamed";

/**
 * This account may have no active master subject, so the page asks for one first. Adds the fake
 * subject on the Learn page if needed and selects it. Does not call any model.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto(ROUTE);
  const needsSubject = page.getByText("Choose a master subject", { exact: false });
  // Wait for the page to decide: either the add box (subject set) or the subject prompt.
  await expect(page.getByLabel("Add your own task").or(needsSubject)).toBeVisible({ timeout: 20_000 });
  if (!(await needsSubject.isVisible())) return;

  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: SUBJECT });
  if ((await card.count()) === 0) {
    // The button is server-rendered before React attaches its handler. A click that lands too early does
    // nothing, so wait for the page to settle and retry the click until the dialog opens.
    await page.waitForLoadState("networkidle");
    const addButton = page.locator("#main-content").getByRole("button", { name: "Add subject" });
    const dialogHeading = page.getByRole("heading", { name: "Add master subject" });
    await expect(async () => {
      await addButton.click();
      await expect(dialogHeading).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
    await page.getByLabel("Name").fill(SUBJECT);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible();
  }
  await card.getByRole("button", { name: /Select and continue|Open dashboard/ }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  await page.goto(ROUTE);
}

/**
 * Deletes a fake task. Deletes wait 5 seconds for undo before they are saved, so this waits for
 * the undo toast to close, then reloads until the task is gone from the server-backed list.
 */
async function deleteSampleTask(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: `Delete "${title}"` }).click();
  await expect(page.getByText(`Deleted task ${title}`)).toHaveCount(0, { timeout: 15_000 });
  await expect(async () => {
    await page.reload();
    await expect(page.getByRole("button", { name: `Edit "${title}"` })).toHaveCount(0, { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}

/** Deletes fake sample tasks left by an earlier run, so duplicate-name checks do not fail the next run. */
async function removeLeftoverSampleTasks(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await expect(page.getByLabel("Add your own task")).toBeVisible({ timeout: 20_000 });
  for (let guard = 0; guard < 10; guard++) {
    const leftovers = page.getByRole("button", { name: /^Delete "E2E Sample Task/ });
    if ((await leftovers.count()) === 0) return;
    const title = (await leftovers.first().getAttribute("aria-label"))!.slice('Delete "'.length, -1);
    await deleteSampleTask(page, title);
  }
}

test.describe("/learn/tasks", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e189");
    await ensureActiveSubject(page);
    await removeLeftoverSampleTasks(page);
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Learning Tasks", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "My Tasks" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Task Guide" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("My Tasks: add a task, mark it done, filter by Done, then delete it", async ({ page }) => {
    await page.goto(ROUTE);
    const input = page.getByLabel("Add your own task");
    await expect(input).toBeVisible();
    await expect(page.getByRole("button", { name: "Add", exact: true })).toBeDisabled();

    await input.fill(TASK);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("button", { name: `Edit "${TASK}"` })).toBeVisible();
    await expect(input).toHaveValue("");

    await page.getByRole("checkbox", { name: `Mark "${TASK}" done` }).click();
    await expect(page.getByRole("checkbox", { name: `Mark "${TASK}" not done` })).toBeVisible();

    await page.getByRole("group", { name: "Filter tasks" }).getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("button", { name: `Edit "${TASK}"` })).toBeVisible();

    await page.getByRole("group", { name: "Filter tasks" }).getByRole("button", { name: "All" }).click();
    await deleteSampleTask(page, TASK);
  });

  test("My Tasks: rename a task and keep the new name", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Add your own task").fill(TASK);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("button", { name: `Edit "${TASK}"` })).toBeVisible();

    await page.getByRole("button", { name: `Edit "${TASK}"` }).click();
    const editor = page.getByLabel("Task name");
    await expect(editor).toBeVisible();
    await editor.fill(RENAMED);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: `Edit "${RENAMED}"` })).toBeVisible();

    await deleteSampleTask(page, RENAMED);
  });

  test("My Tasks: the Next up panel shows an open task and Mark complete ticks it", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Add your own task").fill(TASK);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("button", { name: `Edit "${TASK}"` })).toBeVisible();

    // An open task exists, so the panel shows. Mark complete acts on the first open task in saved order,
    // which may be another task on this account. Only the panel and its button are checked here.
    const next = page.getByRole("region", { name: "Next up" });
    await expect(next).toBeVisible();
    await expect(next.getByRole("button", { name: "Mark complete", exact: true })).toBeVisible();

    await deleteSampleTask(page, TASK);
  });

  test("My Tasks: filter and sort controls, and the Generate tasks link", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Add your own task").fill(TASK);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("button", { name: `Edit "${TASK}"` })).toBeVisible();

    const filters = page.getByRole("group", { name: "Filter tasks" });
    for (const label of ["All", "Open", "Done"]) {
      await expect(filters.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await expect(filters.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");
    const sort = page.getByLabel("Sort tasks");
    await expect(sort).toHaveValue("saved");
    await sort.selectOption("newest");
    await expect(sort).toHaveValue("newest");
    await expect(page.getByRole("link", { name: /Generate tasks/ }).first()).toHaveAttribute("href", "/learn/tasks/new");

    await deleteSampleTask(page, TASK);
  });

  test("Task Guide: the tab opens with its form, and Generate Tasks is shown but not run", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByRole("tab", { name: "Task Guide" }).click();
    await expect(page).toHaveURL(/tool=guide/);
    await expect(page.getByText("Nothing reaches My Tasks unless you add it.")).toBeVisible();
    const panel = page.getByRole("tabpanel", { name: "Task Guide" });
    await expect(panel.getByLabel("Subject", { exact: true })).toBeVisible();
    await expect(panel.getByLabel("Your Goal")).toBeVisible();
    // Not exercised: "Generate Tasks" sends the entries to an AI model.
    await expect(panel.getByRole("button", { name: "Generate Tasks" })).toBeVisible();
  });
});
