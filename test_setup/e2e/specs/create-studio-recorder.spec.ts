import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/recorder", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e080");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/recorder");
    await expect(page.getByRole("heading", { name: "Record and listen", level: 1 })).toBeVisible();
    await expect(page.getByText("Sing or play, then hear yourself. Nothing is uploaded.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Music" })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("the reference note buttons are shown and play a tone without an error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/recorder");
    const reference = page.getByRole("region", { name: "Reference notes" });
    for (const note of ["C3", "E3", "G3", "C4", "E4", "G4"]) {
      await expect(reference.getByRole("button", { name: note, exact: true })).toBeEnabled();
    }
    await reference.getByRole("button", { name: "C4", exact: true }).click();
    // Next.js keeps an empty alert region for route announcements, so only alerts with text count.
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a fresh account shows the empty state with no recordings", async ({ page }) => {
    await page.goto("/create/studio/recorder");
    await expect(page.getByRole("heading", { name: "Your recordings", level: 2 })).toBeVisible();
    await expect(page.getByText("None yet. Try one line of a song. Your first take is worth keeping to compare later.")).toBeVisible();
    await expect(page.getByText("Example: sing the first line of a song you know, or play a scale, then press Stop.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Compare" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Record" }).getByRole("status")).toHaveText("Recordings stay in this browser. Clearing browser data removes them.");
    await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
  });

  test("Record is enabled once the recordings have loaded", async ({ page }) => {
    await page.goto("/create/studio/recorder");
    const record = page.getByRole("region", { name: "Record" }).getByRole("button", { name: "Record", exact: true });
    await expect(record).toBeEnabled({ timeout: 15_000 });
    await expect(page.getByText("Loading recordings…")).toHaveCount(0);
  });

  test("Record without microphone access shows an error and records nothing", async ({ page }) => {
    // Not recording audio: the microphone is not granted here, so the app should refuse to start.
    // The app shows "blocked" text only for a NotAllowedError; this sandbox reports a different error, so the generic text appears.
    const problems = watchPage(page);
    await page.goto("/create/studio/recorder");
    const panel = page.getByRole("region", { name: "Record" });
    await panel.getByRole("button", { name: "Record", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Could not start the microphone. Check that one is connected." })).toBeVisible({ timeout: 15_000 });
    await expect(panel.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Your recordings", level: 2 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
