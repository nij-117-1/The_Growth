import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The model button "Get today's sentence" is only checked for visibility, never clicked, because
// it calls the AI model. Earlier sentences and the saved history are read from the seeded account.
test.describe("/linguistic/sentence-of-the-day", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e220");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/sentence-of-the-day");
    await expect(page.getByRole("heading", { name: "Sentence of the Day", level: 1 })).toBeVisible();
    await expect(
      page.getByText("One useful sentence a day in the language you are learning", { exact: false })
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the Situation and Level options and the get-sentence button without calling the model", async ({ page }) => {
    await page.goto("/linguistic/sentence-of-the-day");
    await expect(page.getByText("Situation", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Level", { exact: true }).first()).toBeVisible();
    // Visible and shown as set up, but not clicked: it sends a request to the AI model.
    await expect(page.getByRole("button", { name: "Get today's sentence" })).toBeVisible();
  });

  test("first visit shows the empty state that explains the one-sentence lesson", async ({ page }) => {
    await page.goto("/linguistic/sentence-of-the-day");
    const empty = page.getByText("You get one sentence to hear, understand, and remember.", { exact: false });
    await expect(empty).toBeVisible();
    // The example is rendered twice (desktop empty state and a mobile-only copy); check the visible one.
    await expect(page.getByText("Example (Spanish)", { exact: true }).locator("visible=true")).toBeVisible();
    await expect(page.getByText("You’re pulling my leg.", { exact: true }).locator("visible=true")).toBeVisible();
  });

  test("the Situation option list opens and offers the known situations", async ({ page }) => {
    await page.goto("/linguistic/sentence-of-the-day");
    await page.getByLabel("Situation").click();
    for (const label of ["Business", "Casual", "Literary", "Romantic", "Travel"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
  });

  test("the Level option list opens and offers the known levels", async ({ page }) => {
    await page.goto("/linguistic/sentence-of-the-day");
    await page.getByLabel("Level").click();
    for (const label of ["Beginner", "Intermediate", "Advanced", "Native Level"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
  });
});
