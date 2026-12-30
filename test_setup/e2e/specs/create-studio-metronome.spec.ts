import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/metronome", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e076");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/metronome");
    await expect(page.getByRole("heading", { name: "Metronome", level: 1 })).toBeVisible();
    await expect(page.getByText("A steady click to practise with.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Music" })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("the controls start at their defaults: 80 beats a minute, 4 beats, no silent bars", async ({ page }) => {
    await page.goto("/create/studio/metronome");
    const panel = page.getByRole("region", { name: "Metronome" });
    await expect(panel.getByText("80", { exact: true })).toBeVisible();
    await expect(panel.getByRole("radio", { name: "4", exact: true })).toBeChecked();
    await expect(panel.getByRole("radio", { name: "Never", exact: true })).toBeChecked();
    await expect(panel.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expect(page.getByText("Start slowly. Raise the speed only when you can play it cleanly.")).toBeVisible();
  });

  test("the speed slider updates the shown beats a minute", async ({ page }) => {
    await page.goto("/create/studio/metronome");
    const slider = page.getByRole("slider");
    await expect(slider).toHaveAttribute("min", "40");
    await expect(slider).toHaveAttribute("max", "208");
    await slider.focus();
    for (let i = 0; i < 20; i += 1) await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("100");
    await expect(page.getByText("100", { exact: true })).toBeVisible();
  });

  test("beats per bar and silent bars can be changed", async ({ page }) => {
    await page.goto("/create/studio/metronome");
    const panel = page.getByRole("region", { name: "Metronome" });

    // The beat row also shows "3", so pick the option inside its own group.
    await panel.getByRole("group", { name: "Beats in a bar" }).getByText("3", { exact: true }).click();
    await expect(panel.getByRole("radio", { name: "3", exact: true })).toBeChecked();
    await expect(panel.getByRole("radio", { name: "4", exact: true })).not.toBeChecked();

    await panel.getByText("Every 2nd bar", { exact: true }).click();
    await expect(panel.getByRole("radio", { name: "Every 2nd bar", exact: true })).toBeChecked();
    await expect(panel.getByRole("radio", { name: "Never", exact: true })).not.toBeChecked();
  });

  test("Start changes to Stop and back again, with no sound error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/metronome");
    const panel = page.getByRole("region", { name: "Metronome" });

    await panel.getByRole("button", { name: "Start", exact: true }).click();
    const stop = panel.getByRole("button", { name: "Stop", exact: true });
    await expect(stop).toBeVisible();
    await expect(panel.getByRole("status")).toHaveText("Keep with the click.");
    // Ignore the empty route announcer alert; fail only if a message is shown.
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);
    await expect(page.getByText("This browser cannot play sound.")).toHaveCount(0);

    await stop.click();
    await expect(panel.getByRole("button", { name: "Start", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
