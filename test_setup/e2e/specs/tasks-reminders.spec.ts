import { expect, type Page, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tasks/reminders: a saved list of repeat reminders, an add/edit dialog, and an alert status box.
// Tests run in file order with one worker. Each test that needs a reminder adds its own with a
// unique name, so one failing test does not block the others.
// No test calls a model. The "Send a test" button is not used.

/** Adds a reminder through the header button and the dialog. Returns the dialog locator after save. */
async function addReminder(page: Page, name: string, unit: "Minutes" | "Hours" | "Days", every: string) {
  await page.getByRole("button", { name: "Add reminder" }).first().click();
  const dialog = page.getByRole("dialog", { name: "New reminder" });
  await dialog.getByLabel("What to remember").fill(name);
  await dialog.getByRole("button", { name: unit, exact: true }).click();
  await dialog.getByLabel("Repeat every").fill(every);
  await dialog.getByRole("button", { name: "Add reminder" }).click();
  await expect(dialog).toBeHidden();
}

test.describe("/tasks/reminders", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e302");
  });

  test("first run: the page shows its heading, the empty state, and example starters", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await expect(page.getByRole("heading", { name: "Reminders", level: 1 })).toBeVisible();
    await expect(page.getByText("No reminders yet. Start from an example, or make your own.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Review the day, daily at 20:00" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Brush teeth, daily at 07:30" })).toBeEnabled();
    await expect(page.getByRole("region", { name: "How alerts reach you" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first example starter is fully visible, not under the sidebar", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    const sidebar = await page.locator('[data-slot="sidebar"]').first().boundingBox();
    const starter = await page.getByRole("button", { name: "Drink water, every 2 hours" }).boundingBox();
    expect(sidebar, "sidebar has a box").not.toBeNull();
    expect(starter, "first starter has a box").not.toBeNull();
    // Fails on the current build: the starter row overflows the card and its first button sits under the sidebar.
    expect(starter!.x, "first starter is under the sidebar").toBeGreaterThanOrEqual(sidebar!.x + sidebar!.width);
    await expectHealthy(page, problems);
  });

  test("an example starter opens the dialog with its name filled in, and saving adds a card", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await page.getByRole("button", { name: "Review the day, daily at 20:00" }).click();
    const dialog = page.getByRole("dialog", { name: "New reminder" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("What to remember")).toHaveValue("Review the day");
    await dialog.getByRole("button", { name: "Add reminder" }).click();
    await expect(page.getByText("Reminder added")).toBeVisible();
    await expect(dialog).toBeHidden();
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Review the day" }) });
    await expect(card).toContainText("at 20:00");
    await expectHealthy(page, problems);
  });

  test("a card can be paused with its switch and shows Paused", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await addReminder(page, "Pause check", "Hours", "2");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Pause check" }) });
    const toggle = card.getByRole("switch", { name: "Reminder Pause check" });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await expect(card.getByText("Paused", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form rejects an out-of-range interval with a message and keeps the dialog open", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await page.getByRole("button", { name: "Add reminder" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New reminder" });
    await dialog.getByLabel("What to remember").fill("Stand up");
    await dialog.getByRole("button", { name: "Minutes", exact: true }).click();
    await dialog.getByLabel("Repeat every").fill("2");
    await dialog.getByRole("button", { name: "Add reminder" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Repeat every 5 to 1440 minutes.");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });

  test("a reminder can be edited and then deleted after confirming", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await addReminder(page, "Stretch check", "Hours", "3");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Stretch check" }) });
    await expect(card).toContainText("Every 3 hours");

    await page.getByRole("button", { name: "Edit reminder Stretch check" }).click();
    const editDialog = page.getByRole("dialog", { name: "Edit reminder" });
    await expect(editDialog.getByLabel("Repeat every")).toHaveValue("3");
    await editDialog.getByLabel("Repeat every").fill("4");
    await editDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Reminder updated")).toBeVisible();
    await expect(card).toContainText("Every 4 hours");

    await page.getByRole("button", { name: "Delete reminder Stretch check" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Delete Stretch check?" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("heading", { name: "Stretch check" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the dialog previews the schedule in words, and waits for a name before it does", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await page.getByRole("button", { name: "Add reminder" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New reminder" });
    await expect(dialog.getByText("Add a name, a valid repeat, and at least one day to see the schedule here.")).toBeVisible();
    await dialog.getByLabel("What to remember").fill("Preview water");
    await dialog.getByRole("button", { name: "Minutes", exact: true }).click();
    await dialog.getByLabel("Repeat every").fill("30");
    await expect(dialog.getByText("Preview: Preview water · Every 30 minutes · 09:00–21:00 · Every day")).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });

  test("the Today summary shows counts and a next alert time once reminders exist", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/reminders");
    await addReminder(page, "Summary check", "Hours", "3");
    const today = page.getByRole("region", { name: "Today", exact: true });
    await expect(today).toBeVisible();
    await expect(today.getByText("Done", { exact: true })).toBeVisible();
    await expect(today.getByText("Skipped", { exact: true })).toBeVisible();
    await expect(today.getByText("Next alert", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
