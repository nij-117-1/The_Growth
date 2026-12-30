import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The timer's own panel. Scoped so the dev server's "Rendering..." status badge is never matched.
const timerPanel = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Timer" });

test.describe("/personal/body/timer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e242");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body/timer");
    await expect(page.getByRole("heading", { name: "Timers", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Body" })).toHaveAttribute("href", "/personal/body");
    await expectHealthy(page, problems);
  });

  test("lists every ready-made timer, with the first one selected by default", async ({ page }) => {
    await page.goto("/personal/body/timer");
    const labels = [
      "Stretch, about 5 minutes",
      "Stretch, about 10 minutes",
      "Stretch, about 15 minutes",
      "Strength circuit, 2 rounds",
      "Walk and run, beginner",
      "Rounds, 3 × 2 minutes",
    ];
    for (const label of labels) {
      await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Stretch, about 5 minutes", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(timerPanel(page).getByRole("status")).toContainText("Neck, gentle side to side");
    await expect(page.getByText("Round 1 of 7 · ")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
  });

  test("choosing a strength circuit shows its first move and note", async ({ page }) => {
    await page.goto("/personal/body/timer");
    await page.getByRole("button", { name: "Strength circuit, 2 rounds", exact: true }).click();
    await expect(page.getByRole("button", { name: "Strength circuit, 2 rounds", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(timerPanel(page).getByRole("status")).toContainText("Push-up (wall, raised or floor)");
    await expect(page.getByText("Round 1 of 10 · ")).toBeVisible();
    await expect(page.getByText("Slow, controlled repetitions.", { exact: false })).toBeVisible();
  });

  test("a timer named in the address bar opens already selected", async ({ page }) => {
    await page.goto("/personal/body/timer?preset=rounds");
    await expect(page.getByRole("button", { name: "Rounds, 3 × 2 minutes", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Round 1 of 3 · ")).toBeVisible();
  });

  test("start, pause, resume and reset control the timer", async ({ page }) => {
    await page.clock.install();
    await page.goto("/personal/body/timer");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stretch, about 10 minutes", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stretch, about 10 minutes", exact: true })).toBeEnabled();
  });

  test("the next move and the whole routine are shown while a timer runs", async ({ page }) => {
    await page.clock.install();
    await page.goto("/personal/body/timer");
    await expect(timerPanel(page).getByText("Next: Shoulder circles")).toBeVisible();
    await page.getByText("Moves in this routine (7)").click();
    await expect(page.getByRole("listitem").filter({ hasText: "Neck, gentle side to side" }).first()).toHaveAttribute("aria-current", "step");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    // The first move runs 30 s, then a 10 s rest: 35 s in is part way through the rest.
    await page.clock.fastForward("00:35");
    await expect(timerPanel(page).getByText("Rest", { exact: true })).toBeVisible();
    await expect(timerPanel(page).getByText("Next: Shoulder circles")).toBeVisible();
  });

  test("a finished timer can be saved to the body log", async ({ page }) => {
    const problems = watchPage(page);
    await page.clock.install();
    await page.goto("/personal/body/timer?preset=rounds");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.clock.fastForward("09:00");
    await expect(timerPanel(page).getByRole("status").filter({ hasText: "Done. Well done." })).toBeVisible();
    await page.getByRole("button", { name: /^Save \d+ min to my log$/ }).click();
    await expect(page.getByText("Added to your movement and today's body log.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the sound button switches between on and off", async ({ page }) => {
    await page.goto("/personal/body/timer");
    await page.getByRole("button", { name: "Turn sound off", exact: true }).click();
    await expect(page.getByRole("button", { name: "Turn sound on", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Turn sound on", exact: true }).click();
    await expect(page.getByRole("button", { name: "Turn sound off", exact: true })).toBeVisible();
  });
});
