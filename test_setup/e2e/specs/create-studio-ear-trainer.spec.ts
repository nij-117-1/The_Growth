import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/ear-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e073");
  });

  /** Picks a practice mode by clicking its visible label, as a user would. */
  const pickMode = (page: import("@playwright/test").Page, name: string) =>
    page.getByRole("group", { name: "Practise" }).getByText(name, { exact: true }).click();

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/ear-trainer");
    await expect(page.getByRole("heading", { name: "Ear trainer", level: 1 })).toBeVisible();
    await expect(page.getByText("Listen, then name what you heard. Your answers are saved; no sound is.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Music" })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("the Higher or lower mode is selected by default and the Chords mode swaps the question", async ({ page }) => {
    await page.goto("/create/studio/ear-trainer");
    await expect(page.getByRole("radio", { name: "Higher or lower" })).toBeChecked();
    await expect(page.getByText("Is the second note higher, lower or the same?")).toBeVisible();

    await pickMode(page, "Chords");
    await expect(page.getByRole("radio", { name: "Chords" })).toBeChecked();
    await expect(page.getByText("What kind of chord is this?")).toBeVisible();
    const answers = page.getByRole("group", { name: "Your answer" });
    for (const label of ["Major", "Minor", "Diminished", "Augmented"]) {
      await expect(answers.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
  });

  test("the mode can be chosen from the link address", async ({ page }) => {
    await page.goto("/create/studio/ear-trainer?mode=chords");
    await expect(page.getByRole("radio", { name: "Chords" })).toBeChecked();
    await expect(page.getByText("What kind of chord is this?")).toBeVisible();
  });

  test("Meet the sounds first lists each choice with a play button", async ({ page }) => {
    await page.goto("/create/studio/ear-trainer");
    await page.getByText("Meet the sounds first").click();
    const sounds = page.locator("details").getByRole("button");
    for (const label of ["Higher", "Lower", "Same"]) {
      await expect(sounds.filter({ hasText: label }).first()).toBeEnabled();
    }
  });

  test("a question is played, answered on screen, and scored", async ({ page }) => {
    await page.goto("/create/studio/ear-trainer");
    const answers = page.getByRole("group", { name: "Your answer" });

    await expect(answers.getByRole("button").first()).toBeDisabled();
    await expect(page.getByText("Turn your sound on.")).toBeVisible();

    await page.getByRole("button", { name: "Play first sound" }).click();
    await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
    await expect(answers.getByRole("button", { name: "Higher", exact: true })).toBeEnabled();

    await answers.getByRole("button", { name: "Higher", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText(/^(Yes|Not quite): it was (Higher|Lower|Same), starting on [A-G]#?\d?/);
    await expect(page.getByText(/^[01] of 1 right$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Next sound" })).toBeVisible();
  });

  test("changing the mode clears the score", async ({ page }) => {
    await page.goto("/create/studio/ear-trainer");
    await page.getByRole("button", { name: "Play first sound" }).click();
    await page.getByRole("group", { name: "Your answer" }).getByRole("button", { name: "Higher", exact: true }).click();
    await expect(page.getByText(/^[01] of 1 right$/)).toBeVisible();

    await pickMode(page, "5th or octave");
    await expect(page.getByRole("radio", { name: "5th or octave" })).toBeChecked();
    await expect(page.getByText("Turn your sound on.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Play first sound" })).toBeVisible();
  });
});
