import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Calls a model, so never clicked here: "Generate projects", "Generate more", "Regenerate",
// "Generate Blueprint". Their presence and enabled state are checked instead.

test.describe("/work/projects?tool=generate", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e357");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    await expect(page.getByRole("heading", { name: "Project Recommender", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the three tabs are shown and Generate is the selected tab", async ({ page }) => {
    await page.goto("/work/projects?tool=generate");
    await expect(page.getByRole("tab", { name: /My Projects/ })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Generate", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Blueprint", exact: true })).toBeVisible();
  });

  test("the Generate tab shows its form, the empty state and a visible, enabled generate button", async ({ page }) => {
    await page.goto("/work/projects?tool=generate");
    await expect(page.getByLabel("Topic / Technology")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Project Size", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Difficulty Level", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Number of Projects", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("No ideas yet", { exact: true })).toBeVisible();
    // Not clicked: it sends the topic to the AI model.
    await expect(page.getByRole("button", { name: "Generate projects", exact: true })).toBeEnabled();
    await expect(page.getByText("Sent to the AI model:", { exact: false })).toBeVisible();
  });

  test("the My Projects tab opens and shows its saved list or the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    await page.getByRole("tab", { name: /My Projects/ }).click();
    await expect(page).toHaveURL(/tool=mine/);
    await expect(page.getByText("Pick something to build and track it to done.", { exact: false })).toBeVisible({ timeout: 20_000 });
    const empty = page.getByText("No saved projects yet", { exact: true });
    if (await empty.isVisible()) {
      // First-run state: the link leads to the Generate tab.
      await page.getByRole("link", { name: "Generate a project", exact: true }).click();
      await expect(page).toHaveURL(/tool=generate/, { timeout: 20_000 });
    } else {
      await expect(page.getByText(/ done · .* in progress · .* not started/)).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the topic field accepts fake text typed by the user", async ({ page }) => {
    await page.goto("/work/projects?tool=generate");
    const topic = page.getByLabel("Topic / Technology");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await topic.fill("Garden planner in Python");
    await expect(topic).toHaveValue("Garden planner in Python");
  });

  test("the Blueprint tab shows its form and empty state, and the button is not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=generate");
    await page.getByRole("tab", { name: "Blueprint", exact: true }).click();
    await expect(page).toHaveURL(/tool=blueprint/);
    await expect(page.getByRole("tab", { name: "Blueprint", exact: true })).toHaveAttribute("aria-selected", "true");
    const masterTopic = page.getByLabel("Master Topic");
    await expect(masterTopic).toBeVisible({ timeout: 20_000 });
    await masterTopic.fill("Community bike repair");
    await expect(masterTopic).toHaveValue("Community bike repair");
    await expect(page.getByText("No blueprint yet", { exact: true })).toBeVisible();
    // Not clicked: it sends the entries to the AI model.
    await expect(page.getByRole("button", { name: "Generate Blueprint", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the old ?tool=ideas link redirects to the Generate tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=ideas");
    await expect(page).toHaveURL(/\/work\/projects\?tool=generate/, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Generate", exact: true })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });
});
