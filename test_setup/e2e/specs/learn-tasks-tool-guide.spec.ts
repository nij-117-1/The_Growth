import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/tasks?tool=guide";
// Fake text only. Nothing here is sent to a model: "Generate Tasks" is shown but never clicked.
const SUBJECT = "E2E Sample Guide Subject";
const GOAL = "E2E Sample goal for the guide";

test.describe("/learn/tasks?tool=guide", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e191");
  });

  test("the Task Guide tab is selected on a direct link and shows its heading and intro", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("tab", { name: "Task Guide" })).toHaveAttribute("aria-selected", "true");
    // The Task Guide page hides its own heading (hideHeading), so the page title is the hub's "Learning Tasks".
    await expect(page.getByRole("heading", { name: "Learning Tasks", level: 1 })).toBeVisible();
    await expect(page.getByText("Nothing reaches My Tasks unless you add it.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows its fields with the curated defaults", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByLabel("Subject", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Your Goal")).toBeVisible();
    await expect(page.getByText("Intermediate", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("3 tasks", { exact: true })).toBeVisible();
    // The two optional fields sit behind "More options".
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("What you have already done (optional)")).toBeVisible();
    await expect(page.getByLabel("Instructions (optional)")).toBeVisible();
    // Not exercised: "Generate Tasks" sends the entries to an AI model. Checked as shown and enabled only.
    await expect(page.getByRole("button", { name: "Generate Tasks" })).toBeEnabled();
  });

  test("the empty state shows before any tasks are generated", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByText("No tasks yet", { exact: true })).toBeVisible();
    await expect(page.getByText('Try subject "FastAPI" with the goal "Build production-grade Python APIs".')).toBeVisible();
  });

  test("typed entries are kept as a local draft after a reload", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Subject", { exact: true }).fill(SUBJECT);
    await page.getByLabel("Your Goal").fill(GOAL);
    await expect(page.getByLabel("Subject", { exact: true })).toHaveValue(SUBJECT);
    // The draft is written 300 ms after the last keystroke. Wait for the stored copy before reloading.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("learning.guides.task.v1") ?? ""), { timeout: 10_000 })
      .toContain(GOAL);

    await page.reload();
    await expect(page.getByLabel("Subject", { exact: true })).toHaveValue(SUBJECT, { timeout: 15_000 });
    await expect(page.getByLabel("Your Goal")).toHaveValue(GOAL);
  });

  test("switching from My Tasks to Task Guide updates the tab in the link", async ({ page }) => {
    await page.goto("/learn/tasks?tool=mine");
    await expect(page.getByRole("tab", { name: "My Tasks" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Task Guide" }).click();
    await expect(page).toHaveURL(/tool=guide/);
    await expect(page.getByRole("tab", { name: "Task Guide" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Subject", { exact: true })).toBeVisible();
  });
});
