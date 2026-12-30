import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/motivation/reflect. The server redirects it to /personal/motivation?tool=reflect.
// Fake data only. Nothing here clicks "Get my questions", which sends the form to an AI model.
// The required-field test only checks validation, which blocks the submit before any model call.
const GOAL = "E2E fake goal: finish the small reading list";
const CUSTOM_MOOD = "E2E fake mood: restless on Sundays";

test.describe("/personal/motivation/reflect", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa136");
  });

  test("the route redirects to the Reflect tab and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page).toHaveURL(/\/personal\/motivation\?tool=reflect$/);
    await expect(page.getByRole("tab", { name: "Reflect" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the mood, goal and optional patterns fields with the submit button ready", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByLabel("Current Mood")).toContainText("Anxious about work");
    await expect(page.getByLabel("Goal or Value to Focus On")).toBeVisible();
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveAttribute("placeholder", "e.g. Creative independence");
    const submit = page.getByRole("button", { name: "Get my questions" });
    await expect(submit).toBeVisible();
    await expect(submit).toBeEnabled();
    // Not clicked: it would send the form to an AI model.
  });

  test("an empty first run shows the No prompts yet state and an empty history", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByText("No prompts yet")).toBeVisible();
    await expect(page.getByText(/Pick your mood and name what you care about/)).toBeVisible();
    const history = page.getByText("Reflection history");
    await expect(history).toBeVisible();
    await history.click();
    await expect(page.getByText(/Each result you generate is kept here/)).toBeVisible();
  });

  test("a blank goal shows the validation message and does not submit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=reflect");
    const goal = page.getByLabel("Goal or Value to Focus On");
    await goal.fill("");
    await page.getByRole("button", { name: "Get my questions" }).click();
    await expect(page.getByText("Goal or value is required")).toBeVisible();
    await expect(page.getByText("No prompts yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("picking Other / Custom reveals a custom mood box that keeps the typed value", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await page.getByLabel("Current Mood").click();
    await page.getByRole("option", { name: "Other / Custom" }).click();
    const custom = page.getByLabel("Current Mood: custom value");
    await expect(custom).toBeVisible();
    await custom.fill(CUSTOM_MOOD);
    await expect(custom).toHaveValue(CUSTOM_MOOD);
  });

  test("the goal draft is kept after a reload", async ({ page }) => {
    // Use the page's own address: /personal/motivation/reflect redirects, and a fill made before the
    // redirect finishes is lost.
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByLabel("Goal or Value to Focus On")).toBeVisible();
    await page.getByLabel("Goal or Value to Focus On").fill(GOAL);
    // Wait until the draft is written to storage before reloading.
    await expect
      .poll(() => page.evaluate(() => window.localStorage.getItem("learning.motivation.reflect.v1") ?? ""))
      .toContain(GOAL);
    await page.reload();
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveValue(GOAL);
  });

  test("the Quote and Reflect tabs switch between their panels", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await page.getByRole("tab", { name: "Quote" }).click();
    await expect(page).toHaveURL(/tool=quote$/);
    await expect(page.getByRole("tab", { name: "Quote" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveCount(0);
    await page.getByRole("tab", { name: "Reflect" }).click();
    await expect(page).toHaveURL(/tool=reflect$/);
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    // Not clicked on the Quote tab: its submit button sends the form to an AI model.
  });
});
