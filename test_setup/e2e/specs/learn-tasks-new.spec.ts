import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The task count slider. It is the only slider on the page. */
function countSlider(page: Page) {
  return page.getByRole("slider");
}

// The page also has the top-bar "Master subject" picker, so match the field labels exactly.
const subjectField = (page: Page) => page.getByLabel("Subject", { exact: true });
const levelField = (page: Page) => page.getByRole("combobox", { name: "Current level", exact: true });

// A per-run tag: the saved draft can already hold last run's text, and filling the same text again
// changes nothing, so no draft save would start.
const run = Date.now().toString(36);
const SUBJECT = `E2E Gardening basics ${run}`;
const GOAL = `Grow tomatoes on a balcony ${run}`;

/** Opens the form and waits until the saved draft has loaded (the fields are locked until then). */
async function openForm(page: Page): Promise<void> {
  await page.goto("/learn/tasks/new");
  await expect(page.getByLabel("Your goal")).toBeEnabled({ timeout: 30_000 });
}

test.describe("/learn/tasks/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e190");
  });

  test("the page loads and shows its heading and form", async ({ page }) => {
    const problems = watchPage(page);
    await openForm(page);
    await expect(page.getByRole("heading", { name: "Generate Tasks" })).toBeVisible();
    await expect(subjectField(page)).toBeVisible();
    await expect(page.getByLabel("Your goal")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Learning Tasks" })).toHaveAttribute("href", "/learn/tasks");
    await expectHealthy(page, problems);
  });

  test("the empty first-run form has blank fields, Beginner level, 3 tasks, and Generate is blocked", async ({ page }) => {
    await openForm(page);
    // A draft left by an earlier run would fill the form. Clear it first, then wait for the save.
    if ((await subjectField(page).inputValue()) !== "" || (await page.getByLabel("Your goal").inputValue()) !== "") {
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Reset form" }).click();
      await expect(page.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
      await openForm(page);
    }
    await expect(subjectField(page)).toHaveValue("");
    await expect(page.getByLabel("Your goal")).toHaveValue("");
    await expect(levelField(page)).toContainText("Beginner");
    await expect(countSlider(page)).toHaveAttribute("aria-valuenow", "3");
    await expect(page.getByText("Add a subject and a goal to generate tasks.")).toBeVisible();
    // Generate is shown but disabled until a subject and goal are entered. It is never pressed.
    await expect(page.getByRole("button", { name: "Generate tasks" })).toBeDisabled();
  });

  test("typing a subject and goal, then reloading, keeps them and enables Generate", async ({ page }) => {
    await openForm(page);
    await subjectField(page).fill(SUBJECT);
    await expect(subjectField(page)).toHaveValue(SUBJECT);
    await page.getByLabel("Your goal").fill(GOAL);
    await expect(page.getByRole("button", { name: "Generate tasks" })).toBeEnabled();
    await expect(page.getByText("Add a subject and a goal to generate tasks.")).toHaveCount(0);

    await expect(page.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
    await page.reload();
    await expect(subjectField(page)).toHaveValue(SUBJECT, { timeout: 10_000 });
    await expect(page.getByLabel("Your goal")).toHaveValue(GOAL);
    // Clear the saved draft so the blank-form test starts empty on the next run.
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Reset form" }).click();
    await expect(subjectField(page)).toHaveValue("");
    // The reset is saved after a short delay. Wait for the save, or the page closes before it is sent.
    await expect(page.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
  });

  test("the level menu offers the five levels and the choice is shown", async ({ page }) => {
    await openForm(page);
    await levelField(page).click();
    for (const level of ["Beginner", "Intermediate", "Advanced", "Professional", "Expert"]) {
      await expect(page.getByRole("option", { name: level, exact: true })).toBeVisible();
    }
    await page.getByRole("option", { name: "Advanced", exact: true }).click();
    await expect(levelField(page)).toContainText("Advanced");
  });

  test("the task count slider moves with the keyboard", async ({ page }) => {
    await openForm(page);
    const slider = countSlider(page);
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "4");
  });

  test("Reset clears the typed fields after confirming", async ({ page }) => {
    await openForm(page);
    await subjectField(page).fill("Woodworking");
    await page.getByLabel("Your goal").fill("Make a small shelf");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Reset form" }).click();
    await expect(subjectField(page)).toHaveValue("");
    await expect(page.getByLabel("Your goal")).toHaveValue("");
  });

  test("the optional instructions field sits under More options", async ({ page }) => {
    await openForm(page);
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("Instructions (optional)")).toBeVisible();
    // Generate is not pressed: it would send the form to an AI model.
  });
});
