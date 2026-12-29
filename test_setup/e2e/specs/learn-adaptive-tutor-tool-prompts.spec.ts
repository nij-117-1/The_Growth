import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /learn/adaptive-tutor (tabs: Adaptive Tutor, Prompt Templates; the tab is in ?tool=).
// Nothing here clicks "Explain it to me", "Save and explain", "Regenerate", or a reply control, because
// each one sends the question to an AI model. Templates are shared, so the one template this spec
// creates uses a fake name and is deleted again inside the same test.

/** The header button that starts a new lesson session. A saved session row is also named "New session", so scope to the header. */
function newSession(page: Page) {
  return page
    .getByRole("region", { name: "Your lesson sessions" })
    .locator("header")
    .getByRole("button", { name: "New session", exact: true });
}

test.describe("/learn/adaptive-tutor", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e166");
  });

  test("the page loads with both tabs and the Adaptive Tutor tab selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await expect(page.getByRole("tab", { name: "Adaptive Tutor", exact: true })).toHaveAttribute("aria-selected", "true", {
      timeout: 20_000,
    });
    await expect(page.getByRole("tab", { name: "Prompt Templates", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your lesson sessions" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the Prompt Templates tab opens the template library", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await page.getByRole("tab", { name: "Prompt Templates", exact: true }).click();
    await expect(page).toHaveURL(/\/learn\/adaptive-tutor\?tool=prompts/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Prompt Templates", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Saved Templates", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create template", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a deep link to ?tool=prompts opens the Prompt Templates tab directly", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor?tool=prompts");
    await expect(page.getByRole("tab", { name: "Prompt Templates", exact: true })).toHaveAttribute("aria-selected", "true", {
      timeout: 20_000,
    });
    await expect(page.getByRole("heading", { name: "Prompt Templates", exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a new lesson session opens the question form with its submit button ready, and no lesson yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor?tool=adaptive");
    await newSession(page).click();
    await expect(page.getByLabel("What do you want to understand?")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Your level")).toBeVisible();
    await expect(page.getByRole("button", { name: "Explain it to me", exact: true })).toBeEnabled();
    await expect(page.getByText("No lesson yet", { exact: true })).toBeVisible();
    // The submit button is shown but not clicked, because it sends the question to a model.
    await expectHealthy(page, problems);
  });

  test("the question and level fields take fake text, and the question field keeps it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor?tool=adaptive");
    await newSession(page).click();
    const question = page.getByLabel("What do you want to understand?");
    await expect(question).toBeVisible({ timeout: 20_000 });
    await question.fill("Fake question: why do leaves change colour in autumn?");
    await page.getByLabel("Your level").fill("Fake level: Year 7");
    await expect(question).toHaveValue("Fake question: why do leaves change colour in autumn?");
    await expect(page.getByLabel("Your level")).toHaveValue("Fake level: Year 7");
    await expectHealthy(page, problems);
  });

  test("a fake prompt template can be created on Prompt Templates and then deleted", async ({ page }) => {
    const problems = watchPage(page);
    const name = `e2e-fake-tutor-${Date.now()}`;
    await page.goto("/learn/adaptive-tutor?tool=prompts");
    await expect(page.getByRole("heading", { name: "Prompt Templates", exact: true })).toBeVisible({ timeout: 20_000 });

    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("How the tutor should teach").fill("Fake teaching style: short steps with one check question.");
    await page.getByRole("button", { name: "Create template", exact: true }).click();
    // The message is shown once for phones and once for desktop; only the visible copy counts.
    await expect(page.getByText(`Saved "${name}".`, { exact: false }).filter({ visible: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();

    // Clean up the fake template. Deleting asks for confirmation first.
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: `Delete ${name}`, exact: true }).click();
    await expect(page.getByText(`Deleted "${name}".`, { exact: false }).filter({ visible: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: `Delete ${name}`, exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
