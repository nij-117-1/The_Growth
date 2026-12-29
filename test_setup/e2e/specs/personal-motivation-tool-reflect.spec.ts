import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/motivation?tool=reflect. Fake data only.
// "Get my questions" and "Regenerate" send the form to an AI model, so they are only checked
// for visibility and enabled state, never clicked.
const GOAL = "E2E fake goal: finish the small reading list";
const HISTORY_KEY = "learning.motivation.reflect.history.v1";
const FAKE_PROMPT = "E2E fake prompt: what small step felt possible today?";
const FAKE_SHIFT = "E2E fake perspective: progress counts even when it is slow.";

test.describe("/personal/motivation?tool=reflect", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e262");
  });

  test("the page loads with the Reflect tab selected and its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByRole("tab", { name: "Reflect" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the mood and goal fields with the submit button ready, not clicked", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByLabel("Current Mood")).toContainText("Anxious about work");
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveAttribute("placeholder", "e.g. Creative independence");
    // Calls an AI model, so it is only checked as visible and enabled.
    await expect(page.getByRole("button", { name: "Get my questions" })).toBeEnabled();
  });

  test("the empty state and the saved reflection history are shown on first run", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await expect(page.getByText("No prompts yet", { exact: true })).toBeVisible();
    const history = page.locator("details", { hasText: "Reflection history" });
    await expect(history).toContainText("0 saved");
    await history.locator("summary").click();
    await expect(history).toContainText("Each result you generate is kept here.");
  });

  test("a typed goal is kept across a reload, and the draft status says so", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    const goal = page.getByLabel("Goal or Value to Focus On");
    await goal.fill(GOAL);
    await expect(page.getByText(/Draft saved locally|Saved to your account|Saved on this device only/).first()).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveValue(GOAL);
  });

  test("a saved reflection shows its prompts, and an answer typed under a prompt is kept", async ({ page }) => {
    const problems = watchPage(page);
    // Seeds one fake saved result so the result view can be checked without calling a model.
    await page.addInitScript(
      ({ key, prompt, shift }) => {
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(
            key,
            JSON.stringify([
              {
                id: "e2e-fake-1",
                savedAt: new Date().toISOString(),
                starred: false,
                result: { prompts: [prompt], perspective_shift: shift },
              },
            ]),
          );
        }
      },
      { key: HISTORY_KEY, prompt: FAKE_PROMPT, shift: FAKE_SHIFT },
    );
    await page.goto("/personal/motivation?tool=reflect");
    // The saved set is shown by picking it from the history list (no live run needed).
    const history = page.locator("details", { hasText: "Reflection history" });
    await history.locator("summary").click();
    await history.getByRole("list", { name: "Reflection history" }).locator("li button").first().click();
    await expect(page.getByRole("heading", { name: "Journaling Prompts" })).toBeVisible();
    await expect(page.locator("ol").getByText(FAKE_PROMPT)).toBeVisible();
    await expect(page.getByText(FAKE_SHIFT)).toBeVisible();
    const answer = page.getByLabel("Your answer to question 1");
    await answer.fill("E2E fake answer: read one chapter.");
    await expect(answer).toHaveValue("E2E fake answer: read one chapter.");
    // Wait until the answer has reached localStorage (the write is debounced), then reload.
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key) ?? "", HISTORY_KEY))
      .toContain("E2E fake answer: read one chapter.");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Journaling Prompts" })).toBeVisible();
    await expect(page.getByLabel("Your answer to question 1")).toHaveValue("E2E fake answer: read one chapter.");
    await expectHealthy(page, problems);
  });

  test("switching to the Quote tab changes the address and hides the reflection form", async ({ page }) => {
    await page.goto("/personal/motivation?tool=reflect");
    await page.getByRole("tab", { name: "Quote" }).click();
    await expect(page).toHaveURL(/\/personal\/motivation\?tool=quote$/);
    await expect(page.getByRole("tab", { name: "Quote" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Goal or Value to Focus On")).toHaveCount(0);
  });
});
