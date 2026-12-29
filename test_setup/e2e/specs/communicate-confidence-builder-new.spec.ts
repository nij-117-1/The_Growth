import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. This page only shows the form. The "Create tasks" button sends the answers to an AI model,
// so this spec checks it is visible and enabled but never clicks it.

test.describe("/communicate/confidence-builder/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e049");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByRole("heading", { name: "New task set", exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("shows the focus and comfort choices, with Surprise me selected by default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByText("Where do you want to feel more confident?", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("radio", { name: "Surprise me" })).toBeChecked();
    await expect(page.getByText("We pick one area for you when you create tasks.")).toBeVisible();
    for (const label of ["Speaking up", "Asking for help", "Saying no", "Something else"]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole("radio", { name: "Low" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "Medium" })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("picking a preset area shows its hint, and Something else shows a text box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByRole("radio", { name: "Surprise me" })).toBeChecked({ timeout: 20_000 });
    await page.getByText("Speaking up", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Speaking up" })).toBeChecked();
    await expect(page.getByText("Joining in during meetings and group talks.")).toBeVisible();

    await page.getByText("Something else", { exact: true }).click();
    const custom = page.getByPlaceholder("e.g. presenting to the board");
    await expect(custom).toBeVisible();
    await custom.fill("Presenting to the Maple Works board");
    await expect(custom).toHaveValue("Presenting to the Maple Works board");
    await expectHealthy(page, problems);
  });

  test("the optional details fields keep what is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByText("Add details (optional)", { exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByText("Add details (optional)", { exact: true }).click();
    const situation = page.getByLabel("Something coming up");
    const limits = page.getByLabel("Limits or preferences");
    await situation.fill("Team check-in on Thursday with the Pinecrest group");
    await limits.fill("Keep tasks online only");
    await expect(situation).toHaveValue("Team check-in on Thursday with the Pinecrest group");
    await expect(limits).toHaveValue("Keep tasks online only");
    await expectHealthy(page, problems);
  });

  test("the focus and comfort in the link are pre-filled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new?focus=say-no&comfort=medium");
    await expect(page.getByRole("radio", { name: "Saying no" })).toBeChecked({ timeout: 20_000 });
    await expect(page.getByRole("radio", { name: "Medium" })).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the AI notice and Create tasks button are shown and enabled, without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByRole("button", { name: "Create tasks" })).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByText("is sent to an AI model to write the tasks", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Confidence Builder" })).toHaveAttribute("href", "/communicate/confidence-builder");
    await expectHealthy(page, problems);
  });
});
