import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/projects?tool=blueprint", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e356");
  });

  test("the page loads with its heading and the three tabs, Blueprint selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=blueprint");
    await expect(page.getByRole("heading", { level: 1, name: "Project Recommender" })).toBeVisible();
    const tabs = page.getByRole("tablist");
    await expect(tabs.getByRole("tab", { name: /^My Projects/ })).toBeVisible();
    await expect(tabs.getByRole("tab", { name: "Generate", exact: true })).toBeVisible();
    await expect(tabs.getByRole("tab", { name: "Blueprint", exact: true })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("each tab opens and shows its own content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=blueprint");
    const tabs = page.getByRole("tablist");

    await tabs.getByRole("tab", { name: /^My Projects/ }).click();
    await expect(page.getByText("Pick something to build and track it to done.")).toBeVisible();

    await tabs.getByRole("tab", { name: "Generate", exact: true }).click();
    await expect(page.getByText("Describe what you want to build.")).toBeVisible();

    await tabs.getByRole("tab", { name: "Blueprint", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Project Blueprint" })).toBeAttached();
    await expect(page.getByRole("textbox", { name: "Master Topic" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows its required fields, hides the optional one, and the submit button is ready", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=blueprint");
    await expect(page.getByRole("textbox", { name: "Master Topic" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Subtopic Focus" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Target Mastery" })).toBeVisible();

    // Optional field sits behind "More options".
    const more = page.getByRole("button", { name: "More options" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("textbox", { name: "Preferred Industry (optional)" })).toBeVisible();

    // The submit button calls an AI model, so it is only checked here, never clicked.
    await expect(page.getByRole("button", { name: "Generate Blueprint" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows an example before any blueprint is made", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/projects?tool=blueprint");
    await expect(page.getByText("No blueprint yet", { exact: true })).toBeVisible();
    await expect(page.getByText('Try "Full-stack web development"', { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("entries typed into the form are kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    const topic = "E2E fake topic Community gardening";
    await page.goto("/work/projects?tool=blueprint");
    await page.getByRole("textbox", { name: "Master Topic" }).fill(topic);
    await page.getByRole("textbox", { name: "Subtopic Focus" }).fill("E2E fake focus Seed swaps");
    await page.getByRole("textbox", { name: "Target Mastery" }).fill("E2E fake goal Can run one swap");

    // The draft is written 300 ms after the last keystroke, so wait for that write before reloading.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("learning.guides.project-blueprint.v1") ?? ""), { timeout: 10_000 })
      .toContain(topic);

    await page.reload();
    await expect(page.getByRole("textbox", { name: "Master Topic" })).toHaveValue(topic);
    await expect(page.getByRole("textbox", { name: "Subtopic Focus" })).toHaveValue("E2E fake focus Seed swaps");
    await expect(page.getByRole("textbox", { name: "Target Mastery" })).toHaveValue("E2E fake goal Can run one swap");
    await expectHealthy(page, problems);
  });
});
