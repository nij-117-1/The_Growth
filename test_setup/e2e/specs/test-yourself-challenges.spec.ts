import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/test-yourself/challenges", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e303");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/challenges");
    await expect(page.getByRole("heading", { level: 1, name: "Challenge Giver" })).toBeVisible();
    await expect(page.getByText("Practise a skill: get a challenge sized to your level and time", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows its topic, a Tune summary of the default choices, and an AI notice, and Give challenges waits for a topic", async ({ page }) => {
    await page.goto("/test-yourself/challenges");
    await expect(page.getByLabel("Topic or skill")).toBeVisible();
    await expect(page.getByText("Solve a problem · Beginner · 30 min · 3 challenges")).toBeVisible();
    await page.getByText("Tune the challenges").click();
    await expect(page.getByRole("group", { name: "Challenge type" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Skill level" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Time available" })).toBeVisible();
    await expect(page.getByText("Number of challenges")).toBeVisible();
    await expect(page.getByText("AI-generated. Your topic, challenge type, level, time, and instructions are sent to an AI model.")).toBeVisible();

    // Only checks the button state. It is never clicked, because it calls an AI model.
    await expect(page.getByRole("button", { name: "Give challenges", exact: true })).toBeDisabled();
    await expect(page.getByText("Add a topic or skill to enable Give challenges. Try:")).toBeVisible();
  });

  test("a starter topic fills the field and enables Give challenges without starting a run", async ({ page }) => {
    await page.goto("/test-yourself/challenges");
    await expect(page.getByRole("status").filter({ hasText: "No skill is active" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "SQL joins", exact: true }).click();
    await expect(page.getByLabel("Topic or skill")).toHaveValue("SQL joins");
    await expect(page.getByRole("button", { name: "Give challenges", exact: true })).toBeEnabled();
    await expect(page.getByText("Add a topic or skill to enable Give challenges. Try:")).toHaveCount(0);
  });

  test("choice buttons switch the selected option", async ({ page }) => {
    await page.goto("/test-yourself/challenges");
    await page.getByText("Tune the challenges").click();
    const levels = page.getByRole("group", { name: "Skill level" });
    await levels.getByRole("button", { name: "Advanced", exact: true }).click();
    await expect(levels.getByRole("button", { name: "Advanced", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(levels.getByRole("button", { name: "Beginner", exact: true })).toHaveAttribute("aria-pressed", "false");

    const types = page.getByRole("group", { name: "Challenge type" });
    await types.getByRole("button", { name: "Find and fix a bug", exact: true }).click();
    await expect(types.getByRole("button", { name: "Find and fix a bug", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("Tune opens the optional instructions field, and its summary notes custom instructions", async ({ page }) => {
    await page.goto("/test-yourself/challenges");
    await page.getByText("Tune the challenges").click();
    await expect(page.getByLabel("Instructions (optional)")).toBeVisible();
    await page.getByLabel("Instructions (optional)").fill("Use only the standard library");
    await expect(page.getByLabel("Instructions (optional)")).toHaveValue("Use only the standard library");
    await expect(page.getByText("custom instructions", { exact: false })).toBeVisible();
  });

  test("Reset asks for a second tap before clearing the form", async ({ page }) => {
    await page.goto("/test-yourself/challenges");
    await expect(page.getByRole("status").filter({ hasText: "No skill is active" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Topic or skill").fill("Git rebase");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByRole("button", { name: "Tap again to reset", exact: true })).toBeVisible();
    await expect(page.getByLabel("Topic or skill")).toHaveValue("Git rebase");

    await page.getByRole("button", { name: "Tap again to reset", exact: true }).click();
    await expect(page.getByLabel("Topic or skill")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Reset", exact: true })).toBeVisible();
  });
});
