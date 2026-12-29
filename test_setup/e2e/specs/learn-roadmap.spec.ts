import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Only the Roadmaps tab creates data, and only by hand: "Generate Main Points" and the AI
// buttons on the other tabs are checked for visibility and enabled state, never clicked.
// The trigger reads "+ Create Roadmap" (the plus sign is part of its accessible name).
const createButton = (page: Page) => page.getByRole("button", { name: /Create Roadmap$/ });

// Roadmaps are saved under the master subject in use. The fake account starts with none, and the
// list page hides "Create Roadmap" until one is chosen, so set one up through the Learn page first.
async function ensureMasterSubject(page: Page) {
  await page.goto("/learn");
  const addFirst = page.getByRole("button", { name: "Add your first subject", exact: true });
  const select = page.getByRole("button", { name: "Select and continue" }).first();
  const inUse = page.getByText("In use", { exact: true });
  await expect(addFirst.or(select).or(inUse)).toBeVisible({ timeout: 20_000 });

  if ((await addFirst.count()) > 0) {
    await addFirst.click();
    const dialog = page.getByRole("dialog", { name: "Add master subject" });
    await dialog.getByLabel("Name", { exact: true }).fill("E2E Design Basics");
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    // Step 2 of the dialog is optional, so skip it.
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 20_000 });
    // A new subject is chosen as the one in use straight away.
    await expect(inUse.or(select).first()).toBeVisible({ timeout: 20_000 });
  }

  if ((await inUse.count()) === 0) {
    await select.click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  }
}

test.describe("/learn/roadmap", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e182");
  });

  test("the page loads with its heading and all three tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap");
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Roadmaps" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Daily Plan" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "What To Do Now" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Daily Plan tab shows its form with the generate button ready, not clicked", async ({ page }) => {
    await page.goto("/learn/roadmap");
    await page.getByRole("tab", { name: "Daily Plan" }).click();

    await expect(page).toHaveURL(/tool=daily-plan/);
    await expect(page.getByRole("heading", { name: "Daily Study Plan" })).toBeVisible();
    await expect(page.getByLabel("Master Topic", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Time today", { exact: true })).toBeVisible();
    await expect(page.getByText("No plan yet", { exact: true })).toBeVisible();

    // Not clicked: it sends the topic to an AI model.
    await expect(page.getByRole("button", { name: "Generate Daily Plan", exact: true })).toBeEnabled();
  });

  test("the What To Do Now tab shows its form with the action button ready, not clicked", async ({ page }) => {
    await page.goto("/learn/roadmap");
    await page.getByRole("tab", { name: "What To Do Now" }).click();

    await expect(page).toHaveURL(/tool=now/);
    await expect(page.getByRole("heading", { name: "What To Do Now" })).toBeVisible();
    await expect(page.getByText("Loading your saved plan…")).toHaveCount(0, { timeout: 20_000 });

    // Not clicked: it sends the goals to an AI model.
    await expect(page.getByRole("button", { name: "Get next actions", exact: true })).toBeEnabled();
  });

  test("a roadmap can be created by hand from the Roadmaps tab and opens its page", async ({ page }) => {
    const subject = `E2E Roadmap ${Date.now()}`;
    await ensureMasterSubject(page);
    const problems = watchPage(page);
    await page.goto("/learn/roadmap");
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();

    await createButton(page).click();
    const dialog = page.getByRole("dialog", { name: "Create a Learning Roadmap" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Subject", { exact: true }).fill(subject);

    // Points are added by hand, so no AI model is called.
    const pointInput = dialog.getByLabel("Add a main point manually…", { exact: true });
    await pointInput.fill("Basics of layout");
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
    await pointInput.fill("Colour and type");
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
    await expect(dialog.getByText("Basics of layout", { exact: true })).toBeVisible();
    await expect(dialog.getByText("Colour and type", { exact: true })).toBeVisible();

    await dialog.getByRole("button", { name: "Create Roadmap", exact: true }).click();
    await expect(page).toHaveURL(/\/learn\/roadmap\/[^/?]+$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: subject }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the delete confirmation can be cancelled and keeps the roadmap", async ({ page }) => {
    const subject = `E2E Keep ${Date.now()}`;
    await ensureMasterSubject(page);
    await page.goto("/learn/roadmap");
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();

    await createButton(page).click();
    const dialog = page.getByRole("dialog", { name: "Create a Learning Roadmap" });
    await dialog.getByLabel("Subject", { exact: true }).fill(subject);
    await dialog.getByLabel("Add a main point manually…", { exact: true }).fill("First step");
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
    await dialog.getByRole("button", { name: "Create Roadmap", exact: true }).click();
    await expect(page).toHaveURL(/\/learn\/roadmap\/[^/?]+$/, { timeout: 20_000 });

    await page.goto("/learn/roadmap");
    const deleteButton = page.getByRole("button", { name: `Delete roadmap ${subject}` });
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();

    await expect(page.getByRole("alertdialog", { name: "Delete this roadmap?" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("alertdialog", { name: "Delete this roadmap?" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: subject, exact: true })).toBeVisible();
  });
});
