import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/rhythm-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e081");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/rhythm-trainer");
    await expect(page.getByRole("heading", { name: "Rhythm trainer", level: 1 })).toBeVisible();
    await expect(page.getByText("Listen, then tap it back. Your scores are saved.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Music" })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("Easy level shows the pattern, and Level and Speed choices are offered", async ({ page }) => {
    await page.goto("/create/studio/rhythm-trainer");
    await expect(page.getByRole("radio", { name: "Easy" })).toBeChecked();
    await expect(page.getByText(/^Claps on: /)).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide pattern" })).toBeEnabled();
    const levels = page.getByRole("group", { name: "Level" });
    const speeds = page.getByRole("group", { name: "Speed" });
    for (const level of ["Easy", "Medium", "Hard"]) {
      await expect(levels.getByText(level, { exact: true })).toBeVisible();
    }
    for (const speed of ["Slow", "Medium", "Fast"]) {
      await expect(speeds.getByText(speed, { exact: true })).toBeVisible();
    }
  });

  test("Hard level starts with the pattern hidden, and Show pattern reveals it", async ({ page }) => {
    await page.goto("/create/studio/rhythm-trainer?level=Hard");
    await expect(page.getByRole("radio", { name: "Hard" })).toBeChecked();
    await expect(page.getByText("The pattern is hidden. Listen, then tap what you heard. It appears after your try.")).toBeVisible();

    await page.getByRole("button", { name: "Show pattern" }).click();
    await expect(page.getByText(/^Claps on: /)).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide pattern" })).toHaveAttribute("aria-pressed", "true");
  });

  test("Listen plays the rhythm and can be stopped", async ({ page }) => {
    await page.goto("/create/studio/rhythm-trainer");
    await page.getByRole("button", { name: "Listen", exact: true }).click();
    await expect(page.getByRole("region", { name: "Rhythm" }).getByRole("status")).toHaveText("Listen: 4 clicks, then the rhythm.");
    await expect(page.getByRole("button", { name: "Tap it back" })).toHaveCount(0);

    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("button", { name: "Listen", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tap it back" })).toBeVisible();
  });

  test("Tap it back enables the tap pad, and Stop returns it to idle", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/rhythm-trainer");
    const pad = page.getByRole("button", { name: /^Tap (here \(0\)|pad)$/ });
    await expect(pad).toBeDisabled();

    await page.getByRole("button", { name: "Tap it back" }).click();
    await expect(page.getByRole("button", { name: "Tap here (0)" })).toBeEnabled();
    await expect(page.getByRole("region", { name: "Rhythm" }).getByRole("status")).toHaveText("4 clicks, then your turn.");

    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("button", { name: "Tap pad" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("New rhythm keeps the same level and the page stays healthy", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/rhythm-trainer");
    await page.getByRole("button", { name: "New rhythm" }).click();
    await expect(page.getByRole("radio", { name: "Easy" })).toBeChecked();
    await expect(page.getByText(/^Claps on: /)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the recent tries section shows a starting point or last week's score", async ({ page }) => {
    await page.goto("/create/studio/rhythm-trainer");
    await expect(
      page.getByText(/^(Your first try sets the starting point|Last 7 days: \d+%\.|Nothing yet this week\. The week before: \d+%\.)/),
    ).toBeVisible();
  });

  test("the three-step strip marks where the round is, and Easy shows no move-up before a try", async ({ page }) => {
    await page.goto("/create/studio/rhythm-trainer");
    const steps = page.getByRole("list", { name: "How a round works" });
    await expect(steps.getByRole("listitem").first()).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("button", { name: "Move up to Medium" })).toHaveCount(0);
  });
});
