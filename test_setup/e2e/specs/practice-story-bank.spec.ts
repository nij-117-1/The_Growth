import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /practice/story-bank is a server redirect to /communicate/extempore.
// The Story Bank is the "My stories" tab there. Nothing in these tests clicks "Give me a topic",
// "Check with AI", "Shape with AI" or "Start", because each one sends text to an AI model.
const STORY_TITLE = "E2E card machine morning";
const STORY_POINT = "People help more than we expect when we ask.";

/** Deletes the test story if an earlier run left it behind, so titles stay unique. */
async function removeLeftoverStory(page: import("@playwright/test").Page): Promise<void> {
  for (;;) {
    const card = page.getByRole("listitem").filter({ hasText: STORY_TITLE });
    if ((await card.count()) === 0) return;
    await card.first().getByText(STORY_TITLE, { exact: true }).click();
    await card.first().getByRole("button", { name: "Delete story", exact: true }).click();
    await card.first().getByRole("button", { name: `Delete “${STORY_TITLE}”?` }).click();
    await expect(card).toHaveCount(0, { timeout: 20_000 });
  }
}

test.describe("/practice/story-bank", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e271");
  });

  test("the route redirects to Extempore and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/story-bank");
    await expect(page).toHaveURL(/\/communicate\/extempore/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Extempore", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: /^Practise/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /^My stories/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Practise tab shows the topic step with its topic button enabled and does not call the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await expect(page.getByRole("region", { name: "Practice" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: /Give me a topic|Another topic/ })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("My stories opens the story list with a new-story form on a first run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await page.getByRole("tab", { name: /^My stories/ }).click();
    await expect(page.getByRole("tab", { name: /^My stories/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/\d+ of \d+ stories/)).toBeVisible();
    // Empty state: a new account shows the starter text and the form, not a list.
    const starter = page.getByText("Start with one true moment.");
    const addButton = page.getByRole("button", { name: "Add a story", exact: true });
    await expect(starter.or(addButton)).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a new story can be saved and then appears in the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await page.getByRole("tab", { name: /^My stories/ }).click();
    await removeLeftoverStory(page);

    const addButton = page.getByRole("button", { name: "Add a story", exact: true });
    if (await addButton.isVisible()) await addButton.click();

    await page.getByLabel("Short name", { exact: true }).fill(STORY_TITLE);
    await expect(page.getByRole("button", { name: "Check with AI", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Shape with AI" })).toBeEnabled();
    await page.getByLabel("Scene", { exact: true }).fill("Monday, 8am, the shop's card machine stops.");
    await page.getByLabel("Problem", { exact: true }).fill("Twenty people were waiting and nobody carried cash.");
    await page.getByLabel("Turn", { exact: true }).fill("A regular offered to keep a list so people could pay later.");
    await page.getByLabel("Point", { exact: true }).fill(STORY_POINT);
    await page.getByRole("button", { name: "Save story", exact: true }).click();

    const card = page.getByRole("listitem").filter({ hasText: STORY_TITLE });
    await expect(card).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: /^My stories/ })).toContainText("1");
    await expectHealthy(page, problems);
  });

  test("a saved story opens, and Practise this story switches to the Practise tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await page.getByRole("tab", { name: /^My stories/ }).click();

    const card = page.getByRole("listitem").filter({ hasText: STORY_TITLE });
    await card.getByText(STORY_TITLE, { exact: true }).click();
    await expect(card.getByText(STORY_POINT)).toBeVisible();
    await card.getByRole("button", { name: "Practise this story", exact: true }).click();

    await expect(page.getByRole("tab", { name: /^Practise/ })).toHaveAttribute("aria-selected", "true", { timeout: 20_000 });
    // Expected: the topic step opens on "One of my stories" with the story chosen.
    await expect(page.getByRole("radio", { name: /One of my stories/ })).toBeChecked({ timeout: 20_000 });
    await expect(page.getByRole("combobox", { name: "Story to tell" })).toHaveValue(/.+/);
    await expectHealthy(page, problems);
  });

  test("recording a telling adds it to the story, and it can be removed and the story deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/extempore");
    await page.getByRole("tab", { name: /^My stories/ }).click();

    const card = page.getByRole("listitem").filter({ hasText: STORY_TITLE });
    await card.getByText(STORY_TITLE, { exact: true }).click();
    await card.getByPlaceholder("How did they react? (optional)").fill("They laughed and asked for the list.");
    await card.getByRole("button", { name: "I told it", exact: true }).click();
    await expect(card.getByText(/told 1×/)).toBeVisible({ timeout: 20_000 });
    await expect(card.getByText("They laughed and asked for the list.")).toBeVisible();

    await card.getByRole("button", { name: /^Remove the telling on/ }).click();
    await expect(card.getByText(/told 1×/)).toHaveCount(0);

    await card.getByRole("button", { name: "Delete story", exact: true }).click();
    await card.getByRole("button", { name: `Delete “${STORY_TITLE}”?` }).click();
    await expect(page.getByRole("listitem").filter({ hasText: STORY_TITLE })).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: /^My stories/ })).toContainText("0");
    await expectHealthy(page, problems);
  });
});
