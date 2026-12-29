import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The task count slider. It is the only slider on the page. */
function countSlider(page: Page) {
  return page.getByRole("slider");
}

test.describe("/learn/tasks/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e190");
  });

  test("the page loads and shows its heading and form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tasks/new");
    await expect(page.getByRole("heading", { name: "Generate Tasks" })).toBeVisible();
    await expect(page.getByLabel("Subject")).toBeVisible();
    await expect(page.getByLabel("Your goal")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Learning Tasks" })).toHaveAttribute("href", "/learn/tasks");
    await expectHealthy(page, problems);
  });

  test("the empty first-run form has blank fields, Beginner level, 3 tasks, and Generate is blocked", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    await expect(page.getByLabel("Subject")).toHaveValue("");
    await expect(page.getByLabel("Your goal")).toHaveValue("");
    await expect(page.getByRole("combobox")).toContainText("Beginner");
    await expect(countSlider(page)).toHaveAttribute("aria-valuenow", "3");
    await expect(page.getByText("Add a subject and a goal to generate tasks.")).toBeVisible();
    // Generate is shown but disabled until a subject and goal are entered. It is never pressed.
    await expect(page.getByRole("button", { name: "Generate tasks" })).toBeDisabled();
  });

  test("typing a subject and goal, then reloading, keeps them and enables Generate", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    await page.getByLabel("Subject").fill("Gardening basics");
    await expect(page.getByLabel("Subject")).toHaveValue("Gardening basics");
    await page.getByLabel("Your goal").fill("Grow tomatoes on a balcony");
    await expect(page.getByRole("button", { name: "Generate tasks" })).toBeEnabled();
    await expect(page.getByText("Add a subject and a goal to generate tasks.")).toHaveCount(0);

    await expect(page.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
    await page.reload();
    await expect(page.getByLabel("Subject")).toHaveValue("Gardening basics", { timeout: 10_000 });
    await expect(page.getByLabel("Your goal")).toHaveValue("Grow tomatoes on a balcony");
  });

  test("the level menu offers the five levels and the choice is shown", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    await page.getByRole("combobox").click();
    for (const level of ["Beginner", "Intermediate", "Advanced", "Professional", "Expert"]) {
      await expect(page.getByRole("option", { name: level, exact: true })).toBeVisible();
    }
    await page.getByRole("option", { name: "Advanced", exact: true }).click();
    await expect(page.getByRole("combobox")).toContainText("Advanced");
  });

  test("the task count slider moves with the keyboard", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    const slider = countSlider(page);
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "4");
  });

  test("Reset clears the typed fields after confirming", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    await page.getByLabel("Subject").fill("Woodworking");
    await page.getByLabel("Your goal").fill("Make a small shelf");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Reset form" }).click();
    await expect(page.getByLabel("Subject")).toHaveValue("");
    await expect(page.getByLabel("Your goal")).toHaveValue("");
  });

  test("the optional instructions field sits under More options", async ({ page }) => {
    await page.goto("/learn/tasks/new");
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("Instructions (optional)")).toBeVisible();
    // Generate is not pressed: it would send the form to an AI model.
  });
});
