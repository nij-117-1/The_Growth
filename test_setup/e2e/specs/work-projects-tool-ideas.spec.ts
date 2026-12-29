import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/projects", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e358");
  });

  test("the page loads and shows its heading and three tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await expect(page.getByRole("heading", { name: "Project Recommender" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /My Projects/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Generate" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Blueprint" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the old ?tool=ideas link redirects to the Generate tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=ideas");
    await expect(page).toHaveURL(/tool=generate/);
    await expect(page.getByRole("tab", { name: "Generate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Topic / Technology")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("My Projects shows the empty state for a user with no saved projects", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await expect(page.getByRole("tab", { name: /My Projects/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("No saved projects yet")).toBeVisible();
    // Owner scoping: another account's saved project must not appear for this user.
    await expect(page.getByText("Price Tracker with Scheduled Runs")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Generate a project" })).toHaveAttribute(
      "href",
      "/work/projects?tool=generate",
    );
    await expectHealthy(page, problems);
  });

  test("Generate shows the form, the first-run state and a ready submit button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    await expect(page.getByRole("tab", { name: "Generate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("No ideas yet")).toBeVisible();
    await expect(page.getByLabel("Topic / Technology")).toBeEnabled();
    await expect(page.getByLabel("Project Size")).toBeVisible();
    await expect(page.getByLabel("Difficulty Level")).toBeVisible();
    // Not clicked: this button sends a request to the AI model.
    await expect(page.getByRole("button", { name: "Generate projects" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("typing a topic in Generate fills the field without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    const topic = page.getByLabel("Topic / Technology");
    await topic.fill("Fake Garden Planner in Python");
    await expect(topic).toHaveValue("Fake Garden Planner in Python");
    await expectHealthy(page, problems);
  });

  test("Blueprint opens with its form and a ready button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await page.getByRole("tab", { name: "Blueprint" }).click();
    await expect(page).toHaveURL(/tool=blueprint/);
    await expect(page.getByLabel("Master Topic")).toBeVisible();
    await expect(page.getByLabel("Subtopic Focus")).toBeVisible();
    // Not clicked: this button sends a request to the AI model.
    await expect(page.getByRole("button", { name: "Generate Blueprint" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
