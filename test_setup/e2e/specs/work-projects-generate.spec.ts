import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/projects/generate", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e355");
  });

  test("the old generate route redirects to the Generate tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    await expect(page).toHaveURL(/\/work\/projects\?tool=generate/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1, name: "Project Recommender" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Generate" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("the Generate tab shows its form, with the submit button enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    await expect(page.getByLabel("Topic / Technology")).toBeVisible();
    await expect(page.getByLabel("Project Size")).toBeVisible();
    await expect(page.getByLabel("Difficulty Level")).toBeVisible();
    await expect(page.getByText("Number of Projects")).toBeVisible();
    // Not clicked: "Generate projects" sends the topic to an AI model.
    await expect(page.getByRole("button", { name: "Generate projects" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state explains what to do before any ideas exist", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    await expect(page.getByText("No ideas yet")).toBeVisible();
    await expect(page.getByText("Try one of these topics:")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save all (0)" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("tapping an example topic fills the topic field without generating", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    await page.getByRole("button", { name: "Python web scraping" }).click();
    await expect(page.getByLabel("Topic / Technology")).toHaveValue("Python web scraping");
    // Not clicked: "Generate projects" sends the topic to an AI model.
    await expect(page.getByText("No ideas yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing a topic and custom instructions keeps the text in the fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    const topic = page.getByLabel("Topic / Technology");
    await page.getByRole("button", { name: /More options/ }).click();
    const instructions = page.getByLabel("Custom instructions (optional)");
    await expect(instructions).toBeVisible();
    await topic.fill("E2E fake topic Pottery kiln log");
    await instructions.fill("E2E fake rule Use only the standard library");
    await expect(topic).toHaveValue("E2E fake topic Pottery kiln log");
    await expect(instructions).toHaveValue("E2E fake rule Use only the standard library");
    await expectHealthy(page, problems);
  });

  test("the topic text is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects/generate");
    const topic = page.getByLabel("Topic / Technology");
    await topic.fill("E2E fake topic Bird feeder tracker");
    await expect(topic).toHaveValue("E2E fake topic Bird feeder tracker");
    // The draft is written after a short debounce. Wait until it is stored before reloading.
    await expect
      .poll(() => page.evaluate(() => JSON.stringify(window.localStorage)), { timeout: 10_000 })
      .toContain("Bird feeder tracker");
    await page.reload();
    await expect(page.getByLabel("Topic / Technology")).toHaveValue("E2E fake topic Bird feeder tracker", {
      timeout: 20_000,
    });
    await expectHealthy(page, problems);
  });
});
