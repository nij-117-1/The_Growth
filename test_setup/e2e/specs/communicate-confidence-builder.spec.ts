import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/communicate/confidence-builder", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e047");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder");
    await expect(page.getByRole("heading", { name: "Confidence Builder", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Task sets" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Progress/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new account sees the first-run guide and a way to get tasks", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder");
    await expect(page.getByText("How it works", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Pick an area, such as speaking up, and get a few small tasks.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Get your first tasks" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Progress tab shows the empty state for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder");
    await page.getByRole("tab", { name: /^Progress/ }).click();
    await expect(page.getByText("No tasks finished yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Finish a task and it appears here with your before and after ratings.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the new task set form shows its choices and the disclosure, without creating tasks", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByRole("heading", { name: "New task set", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Where do you want to feel more confident?")).toBeVisible();
    await expect(page.getByText("Surprise me", { exact: true })).toBeVisible();
    await expect(page.getByText("Speaking up", { exact: true })).toBeVisible();
    await expect(page.getByText("How comfortable do you feel with this now?")).toBeVisible();

    // Choosing an area only fills the form. The model is not called until "Create tasks" is pressed.
    await page.getByText("Saying no", { exact: true }).click();
    await expect(page.getByText("Turning down small requests clearly and kindly.")).toBeVisible();

    await page.getByText("Add details (optional)", { exact: true }).click();
    await expect(page.getByLabel("Something coming up")).toBeVisible();
    await expect(page.getByLabel("Limits or preferences")).toBeVisible();

    await expect(page.getByRole("button", { name: "Create tasks" })).toBeEnabled();
    await expect(page.getByText(/is sent to an AI model to write the tasks/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the new task set form asks for an area when none is given", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/new");
    await expect(page.getByRole("heading", { name: "New task set", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByText("Something else", { exact: true }).click();
    await page.getByLabel("Where do you want to feel more confident?, your own answer").fill("");
    await page.getByRole("button", { name: "Create tasks" }).click();
    await expect(page.getByText("Pick an area above, or type your own.")).toBeVisible({ timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("an unknown task set id shows the not-found message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/confidence-builder/no-such-set-e2e");
    await expect(page.getByText("This task set could not be found")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: "Back to task sets" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
