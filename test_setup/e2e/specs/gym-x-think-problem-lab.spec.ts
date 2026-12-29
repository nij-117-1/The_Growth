import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/think-problem-lab", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e161");
  });

  test("the page loads and shows its heading, task and attempt box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/think-problem-lab");
    await expect(page.getByRole("heading", { name: "Problem Solving Lab" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText("Method:");
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link leads to the Think app", async ({ page }) => {
    await page.goto("/gym/x/think-problem-lab");
    await expect(page.getByRole("link", { name: "← Think" })).toHaveAttribute("href", "/think");
  });

  test("Another task changes the task to a different starter", async ({ page }) => {
    await page.goto("/gym/x/think-problem-lab");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Method:");
    const before = await task.locator("p").first().textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before ?? "");
    await expect(task).toContainText("Method:");
  });

  test("saving a fake attempt shows it under Past attempts, and it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    const marker = `E2E lab attempt ${Date.now()}`;
    await page.goto("/gym/x/think-problem-lab");
    const attempt = page.getByLabel("Your attempt");
    await attempt.fill(`${marker}. The problem is late bedtimes. Using five whys: I scroll my phone.`);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toHaveCount(1);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: marker });
    await expect(entry).toHaveCount(1);

    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details").filter({ hasText: marker })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("with no saved attempts, the empty message is shown", async ({ page }) => {
    await page.goto("/gym/x/think-problem-lab");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    // Clear this fake account's earlier attempts for this lab, so the empty state can be checked.
    for (let guard = 0; guard < 50; guard++) {
      const deleteButtons = past.getByRole("button", { name: "Delete" });
      if ((await past.locator("details").count()) === 0) break;
      await past.locator("details").first().locator("summary").click();
      await deleteButtons.first().click();
      await past.getByRole("button", { name: /Tap again to delete/ }).first().click();
      await expect(past.getByRole("button", { name: /Tap again to delete/ })).toHaveCount(0);
    }
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });

  test("AI controls are shown and set up, but not clicked", async ({ page }) => {
    await page.goto("/gym/x/think-problem-lab");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    const feedback = page.getByRole("button", { name: "Get AI feedback" });
    await expect(feedback).toBeVisible();
    await expect(feedback).toBeDisabled();
    await page.getByLabel("Your attempt").fill("Enabling check only, not sent.");
    await expect(feedback).toBeEnabled();
  });
});
