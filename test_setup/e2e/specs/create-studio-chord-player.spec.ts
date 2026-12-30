import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/chord-player", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e070");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/chord-player");
    await expect(page.getByRole("heading", { name: "Chord and tune player", level: 1 })).toBeVisible();
    await expect(page.getByText("Type it, then hear it.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Chords mode is selected by default with a starter progression", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await expect(page.getByRole("radio", { name: "Chords" })).toBeChecked();
    await expect(page.getByLabel("Chords, separated by spaces")).toHaveValue("C Am F G");
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  });

  test("the A tune mode shows its own note line", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.getByText("A tune", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "A tune" })).toBeChecked();
    await expect(page.getByLabel("Notes, separated by spaces")).toHaveValue("C C G G A A G");
    await expect(page.getByRole("group", { name: "Add a note" })).toBeVisible();
  });

  test("a chord button adds the chord to the line", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.getByLabel("Chords, separated by spaces").fill("C");
    await page.getByRole("group", { name: "Add a chord from the key of C" }).getByRole("button", { name: "Dm", exact: true }).click();
    await expect(page.getByLabel("Chords, separated by spaces")).toHaveValue("C Dm");
  });

  test("an unknown chord is reported as skipped", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.getByLabel("Chords, separated by spaces").fill("C Xq");
    const skipped = page.getByRole("status").filter({ hasText: "Skipped" });
    await expect(skipped).toContainText("Skipped: Xq");
    await expect(skipped).toContainText("Try names like C, Am, G7 or Dm7");
  });

  test("Play switches to Stop and back", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });

  test("Clear empties the line and disables Play", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByLabel("Chords, separated by spaces")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeDisabled();
  });

  test("the back link returns to Music", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Music" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/music/);
  });

  test("an empty line offers examples, and Put back restores a cleared line", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByText("Nothing to play yet.")).toBeVisible();
    await page.getByRole("button", { name: /^Jazz:/ }).click();
    await expect(page.getByLabel("Chords, separated by spaces")).toHaveValue("Dm7 G7 Cmaj7");
    await page.getByRole("button", { name: "Clear" }).click();
    await page.getByRole("button", { name: "Put back" }).click();
    await expect(page.getByLabel("Chords, separated by spaces")).toHaveValue("Dm7 G7 Cmaj7");
  });

  test("tapping a chord block lights it while it sounds", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Hear Am" }).click();
    await expect(page.getByRole("button", { name: "Hear Am" })).toHaveAttribute("aria-current", "step");
  });

  test("Repeat can be switched on and off", async ({ page }) => {
    await page.goto("/create/studio/chord-player");
    const repeat = page.getByRole("checkbox", { name: "Repeat" });
    await expect(repeat).not.toBeChecked();
    await repeat.check();
    await expect(repeat).toBeChecked();
  });
});
