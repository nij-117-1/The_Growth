import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/projects", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e354");
  });

  test("the page loads and shows its heading and three tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await expect(page.getByRole("heading", { level: 1, name: "Project Recommender" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /My Projects/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Generate" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Blueprint" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Generate tab opens its form and empty state, without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await page.getByRole("tab", { name: "Generate" }).click();
    await expect(page).toHaveURL(/tool=generate/, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Generate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Topic / Technology")).toBeVisible();
    await expect(page.getByLabel("Project Size")).toBeVisible();
    await expect(page.getByLabel("Difficulty Level")).toBeVisible();
    await expect(page.getByText("No ideas yet")).toBeVisible();
    // Not clicked: "Generate projects" sends the topic to an AI model.
    await expect(page.getByRole("button", { name: "Generate projects" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("typing a topic on the Generate tab keeps the text in the field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    const topic = page.getByLabel("Topic / Technology");
    await topic.fill("E2E fake topic Garden planner");
    await expect(topic).toHaveValue("E2E fake topic Garden planner");
    await expectHealthy(page, problems);
  });

  test("the Blueprint tab shows its fields and is not run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await page.getByRole("tab", { name: "Blueprint" }).click();
    await expect(page).toHaveURL(/tool=blueprint/, { timeout: 20_000 });
    await expect(page.getByLabel("Master Topic")).toBeVisible();
    await expect(page.getByLabel("Subtopic Focus")).toBeVisible();
    await expect(page.getByLabel("Target Mastery")).toBeVisible();
    await expect(page.getByText("No blueprint yet")).toBeVisible();
    // Not clicked: "Generate Blueprint" sends the entries to an AI model.
    await expect(page.getByRole("button", { name: "Generate Blueprint" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the My Projects tab shows an empty state with a link to Generate", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects");
    await expect(page.getByText("No saved projects yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Generate a project" })).toHaveAttribute(
      "href",
      "/work/projects?tool=generate",
    );
    await expectHealthy(page, problems);
  });

  test("the old ?tool=ideas link opens the Generate tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=ideas");
    await expect(page).toHaveURL(/tool=generate/, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Generate" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });
});
