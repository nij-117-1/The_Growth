import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Fake story text only. Saving a story stores it locally and calls no model. */
const TITLE = `The card machine morning ${Date.now()}`;

async function openPractise(page: Page): Promise<void> {
  await page.goto("/communicate/extempore");
  await expect(page.getByRole("tab", { name: "Practise" })).toBeVisible({ timeout: 20_000 });
}

test.describe("/communicate/extempore", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e053");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await expect(page.getByRole("heading", { name: "Extempore", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Practise" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /My stories/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Practise tab shows the three steps and the topic choices", async ({ page }) => {
    const problems = watchPage(page);
    await openPractise(page);
    const steps = page.getByRole("list", { name: "Steps" });
    await expect(steps).toContainText("Topic");
    await expect(steps).toContainText("Speak");
    await expect(steps).toContainText("Listen and rate");
    await expect(page.getByRole("radio", { name: /Give me a topic/ })).toBeAttached();
    await expect(page.getByRole("radio", { name: /I will choose/ })).toBeAttached();
    await expect(page.getByRole("radio", { name: /One of my stories/ })).toBeAttached();
    await expect(page.getByLabel("1 min", { exact: true })).toBeAttached();
    await expect(page.getByLabel("2 min", { exact: true })).toBeAttached();
    await expect(page.getByLabel("3 min", { exact: true })).toBeAttached();
    await expect(page.getByText("Choose a topic to start.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start: I am ready to speak" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the AI topic button is shown and enabled, without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await openPractise(page);
    await page.getByRole("radio", { name: /Give me a topic/ }).check({ force: true });
    await expect(page.getByRole("button", { name: "Give me a topic", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("typing my own topic enables the start button and opens the speak step", async ({ page }) => {
    const problems = watchPage(page);
    await openPractise(page);
    await page.getByRole("radio", { name: /I will choose/ }).check({ force: true });
    await page.getByLabel("Your topic", { exact: true }).fill("A time I changed my mind about something small");
    const start = page.getByRole("button", { name: "Start: I am ready to speak" });
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.getByRole("heading", { name: "A time I changed my mind about something small" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Back to the topic" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state on a new account explains how to start", async ({ page }) => {
    const problems = watchPage(page);
    await openPractise(page);
    await expect(page.getByRole("heading", { name: "Your takes", exact: true })).toBeVisible();
    await expect(page.getByText(/No takes yet\./)).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("saving a story, then practising it, opens it as the topic", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await page.getByRole("tab", { name: /My stories/ }).click();
    const addStory = page.getByRole("button", { name: "Add a story", exact: true });
    await expect(addStory.or(page.getByRole("heading", { name: "New story", exact: true }))).toBeVisible({ timeout: 20_000 });
    if (await addStory.isVisible()) await addStory.click();
    await expect(page.getByRole("heading", { name: "New story", exact: true })).toBeVisible();

    await page.getByLabel("Short name", { exact: true }).fill(TITLE);
    await page.getByLabel("Scene", { exact: true }).fill("Monday, 8am, the shop's card machine stops.");
    await page.getByLabel("Problem", { exact: true }).fill("Twenty people were waiting and nobody carried cash.");
    await page.getByLabel("Turn", { exact: true }).fill("A regular offered to keep a list so people could pay later.");
    await page.getByLabel("Point", { exact: true }).fill("People help more than we expect when we ask.");
    await page.getByRole("button", { name: "Save story", exact: true }).click();

    const card = page.locator("summary", { hasText: TITLE });
    await expect(card).toBeVisible({ timeout: 20_000 });
    await card.click();
    await page.getByRole("button", { name: "Practise this story", exact: true }).first().click();

    await expect(page.getByRole("tab", { name: "Practise" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Start: I am ready to speak" })).toBeEnabled();
    await page.getByRole("button", { name: "Start: I am ready to speak" }).click();
    await expect(page.getByRole("heading", { name: `Tell the story: ${TITLE}` })).toBeVisible();
    await expectHealthy(page, problems);

    // Clean up the fake story so reruns start from the same state.
    // The card is still open from the click above, so no second summary click (that would close it).
    await page.getByRole("tab", { name: /My stories/ }).click();
    await page.getByRole("button", { name: "Delete story", exact: true }).first().click();
    await page.getByRole("button", { name: `Delete “${TITLE}”?` }).click();
    await expect(page.getByRole("tabpanel", { name: /My stories/ }).getByText(TITLE)).toHaveCount(0, { timeout: 20_000 });

    // A deleted story must not stay as the topic on the Practise tab.
    await page.getByRole("tab", { name: "Practise" }).click();
    await expect(page.getByRole("heading", { name: `Tell the story: ${TITLE}` })).toHaveCount(0, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
