import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A tiny 1x1 PNG, generated in memory, used as a fake reference picture.
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("/create/studio/figure-timer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e074");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/figure-timer");
    await expect(page.getByRole("heading", { name: "Figure drawing timer", level: 1 })).toBeVisible();
    await expect(page.getByText("Draw the whole pose fast. Big lines first, details later.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup shows the timing, pose count and picture options with 1 min and 5 poses selected", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    for (const name of ["30 sec", "1 min", "2 min", "5 min"]) {
      await expect(page.getByRole("radio", { name })).toBeAttached();
    }
    await expect(page.getByRole("radio", { name: "1 min" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "5", exact: true })).toBeChecked();
    await expect(page.getByRole("radio", { name: "10", exact: true })).not.toBeChecked();
    await expect(page.getByText("Use your own pictures (optional)")).toBeVisible();
    await expect(page.getByText("Without pictures you get stick-figure poses.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start drawing" })).toBeEnabled();
  });

  test("Start drawing shows pose 1 of 5 with a stick figure and the timer", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.getByRole("button", { name: "Start drawing" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Pose 1 of 5" })).toBeVisible();
    await expect(page.getByRole("timer", { name: "Time left" })).toHaveText("1:00");
    await expect(page.getByRole("img", { name: "Stick figure pose to draw" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next pose" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();
  });

  test("Pause and Resume mark the pose as paused", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.getByRole("button", { name: "Start drawing" }).click();
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Pose 1 of 5 (paused)" })).toBeVisible();
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.getByRole("status").filter({ hasText: "(paused)" })).toHaveCount(0);
  });

  test("Next pose moves on, and Stop returns to the setup", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.getByRole("button", { name: "Start drawing" }).click();
    await page.getByRole("button", { name: "Next pose" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Pose 2 of 5" })).toBeVisible();
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("button", { name: "Start drawing" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Figure drawing timer", level: 1 })).toBeVisible();
  });

  test("a reference picture replaces the stick figure", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.locator('input[type="file"]').setInputFiles({ name: "pose-a.png", mimeType: "image/png", buffer: PNG_1X1 });
    await page.getByRole("button", { name: "Start drawing" }).click();
    await expect(page.getByRole("img", { name: "Your reference picture" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Stick figure pose to draw" })).toHaveCount(0);
  });

  test("the plan line states the poses, time per pose and total time", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await expect(page.getByText("Plan: 5 poses × 1 min = 5 min")).toBeVisible();
    await page.getByRole("radio", { name: "30 sec" }).check({ force: true });
    await expect(page.getByText("Plan: 5 poses × 30 sec = 2 min 30 sec")).toBeVisible();
  });

  test("Stop and save ends the session and keeps the poses already started", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.getByRole("button", { name: "Start drawing" }).click();
    await page.getByRole("button", { name: "Next pose" }).click();
    await page.getByRole("button", { name: "Stop and save" }).click();
    await expect(page.getByText("Stopped. Saved 2 of 5 poses.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Draw again" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start drawing" })).toBeVisible();
  });

  test("the sessions summary is shown after the setup, not above it", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    const start = page.getByRole("button", { name: "Start drawing" });
    const summary = page.getByRole("region", { name: "Your sessions" });
    await expect(summary).toBeVisible();
    const startBox = await start.boundingBox();
    const summaryBox = await summary.boundingBox();
    expect(startBox && summaryBox && summaryBox.y > startBox.y).toBe(true);
  });

  test("finishing all five poses shows the done message", async ({ page }) => {
    await page.goto("/create/studio/figure-timer");
    await page.getByText("30 sec", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "30 sec" })).toBeChecked();
    await page.getByRole("button", { name: "Start drawing" }).click();
    // Pose 1 is on screen; four clicks reach pose 5, and the fifth click finishes the session.
    for (let pose = 1; pose < 5; pose++) {
      await page.getByRole("button", { name: "Next pose" }).click();
    }
    await expect(page.getByRole("status").filter({ hasText: "Pose 5 of 5" })).toBeVisible();
    await page.getByRole("button", { name: "Next pose" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Done: 5 poses drawn." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start drawing" })).toBeVisible();
  });
});
