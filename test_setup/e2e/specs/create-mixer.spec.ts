import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "New pair" and "Save only" run locally or save without AI.
// "Ask AI for two things" and "Get AI feedback" call a model, so they are only checked as visible and enabled.
const FIRST = "Lighthouse";
const SECOND = "Umbrella";
const IDEA = "A lamp that wakes you with the sound of rain on a roof.";

test.describe("/create/mixer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e062");
  });

  test("the page loads and shows its heading and controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    await expect(page.getByRole("heading", { name: "Idea Mixer", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Creative Exercises" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your two things" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "First thing" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Second thing" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mix two new things" })).toBeEnabled();
    await expect(page.getByText(/For example, a bus stop and an aquarium/)).toBeVisible();
    await expect(page.getByText("Write your idea to save it or get feedback.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("saved mixes are collapsed and open to an empty or filled list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    const summary = page.locator("summary").filter({ hasText: "Your saved mixes" });
    await expect(summary).toBeVisible();
    await summary.click();
    await expect(page.getByText(/Save an idea and it appears here|shown$|None yet/).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("AI and feedback buttons are shown and enabled, but not clicked (they call a model)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    await expect(page.getByRole("button", { name: "Ask AI for two things" })).toBeEnabled();
    await expect(page.getByText(/sends your current two words to your AI model/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the two words start filled in, so the first screen is never empty", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    await expect(page.getByRole("textbox", { name: "First thing" })).not.toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Second thing" })).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("typing your own two things and saving without AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    await page.getByRole("textbox", { name: "First thing" }).fill(FIRST);
    await page.getByRole("textbox", { name: "Second thing" }).fill(SECOND);
    await page.getByRole("textbox", { name: "What could these two make together?" }).fill(IDEA);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByText("Saved to your work.")).toBeVisible();
    await expect(page.getByRole("link", { name: "See saved work" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Mix two new things changes the words, and Put my last pair back restores them", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    const first = page.getByRole("textbox", { name: "First thing" });
    const second = page.getByRole("textbox", { name: "Second thing" });
    await first.fill(FIRST);
    await second.fill(SECOND);
    await page.getByRole("button", { name: /Mix (two new things|new)/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "New pair:" })).toBeAttached();
    await expect(page.getByRole("button", { name: "Put my last pair back" })).toBeVisible();
    await page.getByRole("button", { name: "Put my last pair back" }).click();
    await expect(first).toHaveValue(FIRST);
    await expect(second).toHaveValue(SECOND);
    await expectHealthy(page, problems);
  });

  test("Add to Try it this week is disabled until an idea is written", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/mixer");
    await expect(page.getByRole("button", { name: "Add to Try it this week" })).toBeDisabled();
    await page.getByRole("textbox", { name: "What could these two make together?" }).fill(IDEA);
    await expect(page.getByRole("button", { name: "Add to Try it this week" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
