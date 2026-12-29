import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "Save only" stores the attempt without AI. "Get AI feedback" and "New AI task" call a model,
// so they are checked for visibility and state but never clicked.

test.describe("/gym/x/create-reinvent", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e109");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-reinvent");
    await expect(page.getByRole("heading", { name: "Reinvent It", level: 1 })).toBeVisible();
    await expect(page.getByText("Change something that exists: swap, remove, reverse or combine.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Create", exact: true })).toHaveAttribute("href", "/create");
    await expectHealthy(page, problems);
  });

  test("the task shows a starter and Another task changes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-reinvent");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const first = await task.locator("p").first().textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect.poll(async () => task.locator("p").first().textContent()).not.toBe(first);
    await expectHealthy(page, problems);
  });

  test("the form has a field and a text attempt, but no photo upload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-reinvent");
    await expect(page.getByLabel("Your field")).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI buttons are shown and enabled but not clicked, and save buttons wait for an attempt", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-reinvent");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("Fake attempt: a doormat that also sorts post.");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Save only stores an attempt in Past attempts, and Delete removes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-reinvent");
    const marker = `Fake reinvent ${Date.now()}`;
    await page.getByLabel("Your field").fill("pottery");
    await page.getByLabel("Your attempt").fill(`${marker}: a mug with the handle on the inside.`);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: marker });
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry.getByText("a mug with the handle on the inside.", { exact: false })).toBeVisible();

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details").filter({ hasText: marker })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
