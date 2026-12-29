import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /learn/roadmap?tool=now (the "What To Do Now" tab of the Study Plan hub).
// Never clicks the AI buttons ("Get next actions", "Generate Daily Plan", "Generate Main Points").
test.describe("/learn/roadmap?tool=now", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e185");
  });

  test("the What To Do Now tab loads and is selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "What To Do Now" }).first()).toBeVisible();
    await expect(page.getByRole("tab", { name: "What To Do Now" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("first-run state shows the empty result and a usable form", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "No next actions yet" })).toBeVisible();
    await expect(page.getByLabel(/^Goals/)).toBeVisible();
    await expect(page.getByLabel(/^Current situation/)).toBeVisible();
    // Visible and shown as ready, but not clicked: it sends the goals to an AI model.
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeVisible();
  });

  test("situation chips add their phrase to the situation text", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    const situation = page.getByLabel(/^Current situation/);
    await expect(situation).toBeEditable();
    await page.getByRole("button", { name: "15 minutes free" }).click();
    await expect(situation).toHaveValue("15 minutes free.");
    await page.getByRole("button", { name: "Low energy" }).click();
    await expect(situation).toHaveValue("15 minutes free. Low energy.");
  });

  test("typed goals and optional constraints are kept on screen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    await page.getByLabel(/^Goals/).fill("Finish the Harbor Garden plan by Friday");
    await page.getByLabel(/^Current situation/).fill("I have 40 minutes after lunch.");

    await page.getByRole("button", { name: /Time and constraints \(optional\)/ }).click();
    await page.getByLabel("Date and time (optional)").fill("2026-12-30T19:00");
    await expect(page.getByLabel("Date and time (optional)")).toHaveValue("2026-12-30T19:00");
    await page.getByLabel("Constraints or context (optional)").fill("Laptop only.");

    await expect(page.getByLabel(/^Goals/)).toHaveValue("Finish the Harbor Garden plan by Friday");
    await expect(page.getByLabel(/^Current situation/)).toHaveValue("I have 40 minutes after lunch.");
    await expectHealthy(page, problems);
  });

  test("Add next steps from my roadmaps reports a result without calling AI", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    await page.getByRole("button", { name: "Add next steps from my roadmaps" }).click();
    // Either steps were added, or the app says there are none. Both are valid for this account.
    await expect(
      page.getByText(/Added \d+ next steps? from your roadmaps\.|No unfinished roadmap steps found\./),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("Reset asks for confirmation and then clears the form", async ({ page }) => {
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });
    const goals = page.getByLabel(/^Goals/);
    await goals.fill("Read the Quarry Notes chapter");
    await page.getByRole("button", { name: "Reset form and result" }).click();
    await expect(page.getByRole("button", { name: "Confirm reset: clear the form and last result" })).toBeVisible();
    await page.getByRole("button", { name: "Confirm reset: clear the form and last result" }).click();
    await expect(goals).toHaveValue("");
  });

  test("the Roadmaps and Daily Plan tabs open and show their content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/roadmap?tool=now");
    await expect(page.getByRole("button", { name: "Get next actions" })).toBeEnabled({ timeout: 20_000 });

    await page.getByRole("tab", { name: "Roadmaps" }).click();
    await expect(page).toHaveURL(/tool=roadmaps/);
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();
    // This fake account has no master subject chosen, so the app asks for one and hides Create Roadmap.
    await expect(page.getByText("Choose a master subject on the Learn page.")).toBeVisible();

    await page.getByRole("tab", { name: "Daily Plan" }).click();
    await expect(page).toHaveURL(/tool=daily-plan/);
    await expect(page.getByRole("heading", { name: "Daily Study Plan" })).toBeVisible();
    await expect(page.getByLabel("Master Topic", { exact: true })).toBeVisible();
    // Visible, not clicked: it sends the entries to an AI model.
    await expect(page.getByRole("button", { name: "Generate Daily Plan" })).toBeVisible();
    await expect(page.getByText("No plan yet", { exact: true })).toBeVisible();

    await expectHealthy(page, problems);
  });
});
