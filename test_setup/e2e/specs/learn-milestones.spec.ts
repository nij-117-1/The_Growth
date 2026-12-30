import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/milestones";
// Fake subject and milestone names only. Reused across runs, so the setup only adds the subject once.
const SUBJECT = "E2E Sample Subject Milestones";
const MILESTONE = "E2E Sample Milestone";

/** The page header line that names the active subject (the navbar also shows it, hidden on some widths). */
function subjectLine(page: Page) {
  return page.getByText(new RegExp(`Subject:\\s*${SUBJECT}`));
}

/**
 * This account may have no active master subject, so the page shows its empty state first. Adds the
 * fake subject with the page's own "Add a subject" button, which also selects it. Does not call any model.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto(ROUTE);
  const needsSubject = page.getByText("Choose a subject to start your ladder", { exact: true });
  if (!(await needsSubject.isVisible())) return;

  await page.getByRole("button", { name: "Add a subject", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
  await page.getByLabel("Name").fill(SUBJECT);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Skip and add" }).click();
  // Saving and selecting the subject takes a few seconds on the QA server, then the ladder replaces the empty state.
  await expect(subjectLine(page)).toBeVisible({ timeout: 30_000 });
}

test.describe("/learn/milestones", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e175");
    await ensureActiveSubject(page);
  });

  test("the page loads and shows its heading, subject and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Milestones & Portfolio", level: 1 })).toBeVisible();
    await expect(subjectLine(page)).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Milestones/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Portfolio/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run: an empty ladder offers a first step and an empty portfolio explains itself", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByText("No milestones yet")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add milestone" })).toBeEnabled();
    await expect(page.getByRole("heading", { name: "Suggest milestones" })).toBeVisible();

    await page.getByRole("tab", { name: /^Portfolio/ }).click();
    await expect(page.getByText("Your portfolio is empty")).toBeVisible();
  });

  test("the suggest panel is prefilled with the subject and disabled when the topic is cleared", async ({ page }) => {
    await page.goto(ROUTE);
    const topic = page.getByLabel("Topic or skill");
    await expect(topic).toHaveValue(SUBJECT);
    const suggest = page.getByRole("button", { name: "Suggest milestones", exact: true });
    await expect(suggest).toBeEnabled();
    await topic.fill("");
    await expect(suggest).toBeDisabled();
    await topic.fill("E2E sample topic");
    await expect(suggest).toBeEnabled();
    // Not clicked: it sends the topic and subject to the AI model.
  });

  test("the add form asks for a title and a checkable criterion before it saves", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Add milestone" }).click();
    const dialog = page.getByRole("dialog", { name: "Add milestone" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Save milestone" }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0, { timeout: 30_000 });
    await expect(page.getByText("No milestones yet")).toBeVisible();
  });

  test("add a milestone, mark it achieved, see it in the portfolio, then delete it", async ({ page }) => {
    // Four saves in a row; each one waits on the QA server, which is slow when several suites run together.
    test.setTimeout(180_000);
    await page.goto(ROUTE);

    // Add a milestone through the form.
    await page.getByRole("button", { name: "Add milestone" }).click();
    const dialog = page.getByRole("dialog", { name: "Add milestone" });
    await dialog.getByLabel("Title", { exact: true }).fill(MILESTONE);
    await dialog.getByLabel("What you can do").fill("Can name three sample steps in order");
    await dialog.getByRole("button", { name: "Save milestone" }).click();
    await expect(dialog).toHaveCount(0, { timeout: 30_000 });
    await expect(page.getByRole("tab", { name: "Milestones (1)" })).toBeVisible();
    await expect(page.getByText(MILESTONE, { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Not started").first()).toBeVisible();

    // Mark it achieved through the confirm dialog.
    await page.getByRole("button", { name: "Mark achieved", exact: true }).click();
    const confirm = page.getByRole("alertdialog", { name: `Mark “${MILESTONE}” as achieved?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Mark achieved", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: `“${MILESTONE}” marked achieved.` })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "1 of 1 achieved (100%)" })).toBeVisible();

    // It appears in the portfolio.
    await page.getByRole("tab", { name: "Portfolio (1)" }).click();
    await expect(page.getByRole("heading", { name: `Portfolio: ${SUBJECT}` })).toBeVisible();
    await expect(page.getByText(MILESTONE, { exact: false }).first()).toBeVisible();

    // Clean up: back to the ladder, delete the fake milestone so the next run starts empty.
    await page.getByRole("tab", { name: /^Milestones/ }).click();
    await page.getByRole("button", { name: `Delete ${MILESTONE}` }).click();
    const del = page.getByRole("alertdialog", { name: `Delete “${MILESTONE}”?` });
    await del.getByRole("button", { name: "Delete milestone" }).click();
    await expect(page.getByText("No milestones yet")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Milestones (0)" })).toBeVisible();
  });

  // Not covered, and why:
  // - "Suggest milestones" (sends the topic and subject to the AI model). Only its enabled state is checked.
  // - Accepting or discarding an AI suggestion (needs a suggestion first).
  // - Path steps (only shown when this account has an active My Path; none is set up here).
  // - Adding, removing or opening evidence, moving milestones, and the Print and Export buttons on the portfolio.
  // - Owner scoping: no other account's milestones are visible in the UI, so it is not checked.
});
