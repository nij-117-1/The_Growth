import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e176 has no master subject. Without one, the list page shows only the setup prompt
// (no lists, no empty-state card). The new-list form at /learn/pareto-topics/new does not check
// for a subject, so it is tested here. "Generate topics" is checked for state but never clicked,
// because it calls an AI model.
test.describe("/learn/pareto-topics", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e176");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/pareto-topics");
    await expect(page.getByRole("heading", { name: "80/20 Topics", level: 1 })).toBeVisible();
    await expect(page.getByText("Entering a new field? Find the few topics that cover most of the real work.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, it asks the user to choose one and links to Learning", async ({ page }) => {
    await page.goto("/learn/pareto-topics");
    await expect(page.getByText("Choose a master subject to see its topic lists.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Learning" })).toHaveAttribute("href", "/learn");
    await expect(page.getByRole("link", { name: "New topic list" })).toHaveCount(0);
  });

  test("Go to Learning opens the Learning page", async ({ page }) => {
    await page.goto("/learn/pareto-topics");
    await page.getByRole("link", { name: "Go to Learning" }).click();
    await expect(page).toHaveURL(/\/learn\/?$/);
  });

  test("the new-list form shows its fields and a ready, unclicked generate button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/pareto-topics/new");
    await expect(page.getByRole("heading", { name: "New topic list", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Field or subject")).toBeVisible();
    await expect(page.getByLabel("Level to achieve")).toHaveValue("beginner");
    await expect(page.getByRole("button", { name: "Generate topics" })).toBeEnabled();
    await expect(page.getByText("The field, goal, level and instructions are sent to the AI model in your settings to make the topics.")).toBeVisible();
    await expect(page.getByRole("link", { name: "All topic lists" })).toHaveAttribute("href", "/learn/pareto-topics");
    await expectHealthy(page, problems);
  });

  test("typing a field keeps it in the form, and Reset clears it", async ({ page }) => {
    await page.goto("/learn/pareto-topics/new");
    // The form loads its saved draft after mount and would overwrite text typed before that.
    // Wait until the draft has been written to localStorage, which means the form is ready.
    await page.waitForFunction(() => Object.keys(window.localStorage).some((key) => key.includes("pareto-topics.draft")));
    const field = page.getByLabel("Field or subject");
    await field.fill("Data analysis");
    await expect(field).toHaveValue("Data analysis");

    await page.getByRole("button", { name: "Reset form" }).click();
    await expect(field).toHaveValue("");
  });

  test("a field passed in the address fills the form", async ({ page }) => {
    await page.goto("/learn/pareto-topics/new?field=Data%20analysis");
    await expect(page.getByLabel("Field or subject")).toHaveValue("Data analysis");
  });
});
