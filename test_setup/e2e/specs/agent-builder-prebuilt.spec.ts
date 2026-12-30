import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/prebuilt", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e015");
  });

  test("the page loads and shows its heading and category sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    await expect(page.getByRole("heading", { name: "Prebuilt agents" }).first()).toBeVisible();
    await expect(page.getByText("Ready-made assistants for common jobs", { exact: false })).toBeVisible();
    for (const category of ["General", "Learning", "Productivity", "Practice and language", "Writing and prompts"]) {
      await expect(page.getByRole("heading", { name: category, exact: true })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("lists the agents with their switches on, and locks the always-on ones", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    await expect(page.getByRole("heading", { name: "Researcher", exact: true })).toBeVisible();
    await expect(page.getByRole("switch", { name: "Use Researcher" })).toBeChecked();
    await expect(page.getByRole("switch", { name: "Use Quiz Master" })).toBeChecked();
    await expect(page.getByRole("switch", { name: "is always on" }).first()).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the Details button opens the agent's prompt and tools, then closes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    await page.getByRole("button", { name: "Details for Researcher" }).click();
    const dialog = page.getByRole("dialog", { name: "Researcher" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "System prompt" })).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /^Tools \(/ })).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("switching an agent off takes effect at once, and switching it on asks for settings first", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    const sw = page.getByRole("switch", { name: "Use Quiz Master" });
    await sw.click();
    await expect(sw).not.toBeChecked();

    await sw.click();
    const dialog = page.getByRole("dialog", { name: "Turn on Quiz Master" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByText("Quiz Master is on.")).toBeVisible();
    await expect(sw).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the Settings dialog shows the model and prompt fields and closes on Cancel", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    await page.getByRole("button", { name: "Model and prompt for Writer" }).click();
    const dialog = page.getByRole("dialog", { name: "Writer settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Model")).toBeVisible();
    await expect(dialog.getByLabel("System prompt")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("search narrows the list, and an empty search offers to show all again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    const search = page.getByRole("searchbox", { name: "Search prebuilt agents" });
    await search.fill("quiz");
    await expect(page.getByRole("heading", { name: "Quiz Master", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Researcher", exact: true })).toHaveCount(0);
    await search.fill("zz-no-such-agent");
    await expect(page.getByText(/No prebuilt agent matches/)).toBeVisible();
    await page.getByRole("button", { name: "Show all agents" }).click();
    await expect(page.getByRole("heading", { name: "Researcher", exact: true })).toBeVisible();
    await expect(page.getByText(/^Showing \d+ of \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each card folds its features into a disclosure that shows how many are on", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Tutor", exact: true }) });
    const disclosure = card.locator("summary", { hasText: "Features" });
    await expect(disclosure).toContainText(/\d of 7 on/);
    await expect(card.getByText("Canvas", { exact: true })).toBeHidden();
    await disclosure.click();
    await expect(card.getByText("Canvas", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each enabled agent offers a Chat button; no prompt is sent to a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prebuilt");
    // Chat buttons only check visibility here. Clicking one opens Chat, which is not exercised.
    await expect(page.getByRole("button", { name: "Chat with Researcher" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
