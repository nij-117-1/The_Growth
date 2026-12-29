import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only, with invented home-care text. Never clicks "New AI task" or "Get AI feedback":
// both send a prompt to an AI model. Their visible and enabled state is checked instead.
// "Another task" and "Save only" do not call a model, so they are exercised.

test.describe("/gym/x/studio-making-home", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e140");
  });

  test("the page loads and shows the Home care heading, intro and a way back to Making", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    await expect(page.getByRole("heading", { level: 1, name: "Home care" })).toBeVisible();
    await expect(page.getByText("Do one home job and learn from it. About 30 minutes.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Making" })).toHaveAttribute(
      "href",
      "/create/studio/making",
    );
    await expectHealthy(page, problems);
  });

  test("shows a low-risk home task, and Another task changes it to a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const before = await task.locator("p").first().textContent();
    expect(before?.trim().length ?? 0).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before ?? "", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("the AI buttons and the photo option are shown but AI is not called", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toBeVisible();
    await expect(page.getByText("“Get AI feedback” sends your task, field and attempt to your AI model.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a saved attempt, without AI, appears in past attempts and can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();

    const note = `Fake test sink ${Date.now()}: cleared the drain with a plunger.`;
    const saveOnly = page.getByRole("button", { name: "Save only" });
    await expect(saveOnly).toBeDisabled();
    await page.getByRole("textbox", { name: "Your attempt" }).fill(note);
    await expect(saveOnly).toBeEnabled();
    await saveOnly.click();

    await expect(page.getByRole("status")).toHaveText("Saved.", { timeout: 15_000 });
    await expect(past.locator("summary", { hasText: note.slice(0, 30) })).toBeVisible();

    const entry = past.locator("details").filter({ hasText: note.slice(0, 30) }).first();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(past.getByText(note, { exact: false })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("an empty past-attempts list shows its first-run message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    // Saved attempts persist for this fake account between runs, so the message only shows when none exist yet.
    if ((await past.locator("details").count()) === 0) {
      await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("a text file in the photo field is refused with a clear message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-making-home");
    await page.getByLabel(/Photo of your work/).setInputFiles({
      name: "fake-note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not an image"),
    });
    await expect(page.getByRole("alert").filter({ hasText: "Use a JPEG, PNG or WEBP image." })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
