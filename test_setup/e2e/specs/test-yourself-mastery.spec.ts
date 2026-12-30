import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. Names are invented; the runId keeps repeat runs from clashing.
const runId = Date.now().toString(36);
const FIELD = "Maritime insurance";
const TOPIC = `Offer and acceptance ${runId}`;
const SOURCE_TITLE = `Chapter 3 ${runId}`;
const SOURCE_TEXT = "Acceptance must mirror the offer. A counter-offer rejects the original offer and makes a new one.";

test.describe("/test-yourself/mastery", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e306");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mastery");
    await expect(page.getByRole("heading", { name: "Mastery", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a first-run user is asked for a field, and the field opens with its views", async ({ page }) => {
    await page.goto("/test-yourself/mastery");
    const picker = page.getByRole("heading", { name: "Which field do you want to master?" });
    if (await picker.isVisible()) {
      await page.getByLabel("Field to master").fill(FIELD);
      await page.getByRole("button", { name: "Add field", exact: true }).click();
    }
    await expect(page.getByLabel("Field", { exact: true })).toBeVisible();
    const views = page.getByRole("navigation", { name: "Mastery views" });
    for (const name of ["Examine", "Hostile room", "Territory", "Sources"]) {
      await expect(views.getByRole("button", { name, exact: true })).toBeVisible();
    }
    await expect(views.getByRole("button", { name: /^Mistakes/ })).toBeVisible();
  });

  test("Territory: add a topic and see it unproven", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mastery");
    await page.getByRole("navigation", { name: "Mastery views" }).getByRole("button", { name: "Territory", exact: true }).click();
    await page.getByLabel("New topic").fill(TOPIC);
    await page.getByRole("button", { name: "Add topic", exact: true }).click();
    const card = page.getByRole("listitem").filter({ hasText: TOPIC });
    await expect(card).toBeVisible();
    await expect(card.getByText("Not proven yet")).toBeVisible();
    // AI-drafting control is shown and enabled; it is not clicked (calls a model).
    await expect(page.getByRole("button", { name: /Draft my topics|Suggest more topics/ }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the next step is one primary action, shown outside Examine", async ({ page }) => {
    await page.goto("/test-yourself/mastery");
    await page.getByRole("navigation", { name: "Mastery views" }).getByRole("button", { name: "Territory", exact: true }).click();
    await expect(page.getByText("Next step", { exact: true })).toBeVisible();
    // Checked only: the button starts an AI question, so it is not clicked.
    await expect(page.getByRole("button", { name: /Examine me on my weakest spot|Next question|Draft my topics|Resume exam/ }).first()).toBeEnabled();
  });

  test("Examine and Hostile room show their AI entry points with the topic", async ({ page }) => {
    await page.goto("/test-yourself/mastery");
    const views = page.getByRole("navigation", { name: "Mastery views" });
    await views.getByRole("button", { name: "Examine", exact: true }).click();
    await expect(views.getByRole("button", { name: "Examine", exact: true })).toHaveAttribute("aria-current", "page");
    // Checked only: these start an AI question or verdict, so they are not clicked.
    await expect(page.getByRole("button", { name: /Examine me on my weakest spot|Next question|Answer/ }).first()).toBeEnabled();

    await views.getByRole("button", { name: "Hostile room", exact: true }).click();
    for (const name of ["The sceptic", "The confident one", "The beginner"]) {
      await expect(page.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(page.getByLabel("Topic")).toContainText(TOPIC);
    await expect(page.getByRole("button", { name: "Enter the room", exact: true })).toBeEnabled();
  });

  test("Sources: add a passage, read it, then remove it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mastery");
    await page.getByRole("navigation", { name: "Mastery views" }).getByRole("button", { name: "Sources", exact: true }).click();
    await page.getByLabel("Where it is from").fill(SOURCE_TITLE);
    await page.getByLabel(/The passage/).fill(SOURCE_TEXT);
    await page.getByRole("button", { name: "Add source", exact: true }).click();

    const item = page.getByRole("listitem").filter({ hasText: SOURCE_TITLE });
    await expect(item).toBeVisible();
    await item.getByText(SOURCE_TITLE, { exact: true }).click();
    await expect(item.getByText(SOURCE_TEXT)).toBeVisible();

    await item.getByRole("button", { name: "Remove", exact: true }).click();
    await item.getByRole("button", { name: "Tap again to remove this source" }).click();
    await expect(item).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Mistakes shows its list or the empty message", async ({ page }) => {
    await page.goto("/test-yourself/mastery");
    await page.getByRole("navigation", { name: "Mastery views" }).getByRole("button", { name: /^Mistakes/ }).click();
    await expect(page.getByText(/No open mistakes\.|You: /).first()).toBeVisible();
  });

  test("Territory: remove the topic with two taps", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/mastery");
    await page.getByRole("navigation", { name: "Mastery views" }).getByRole("button", { name: "Territory", exact: true }).click();
    const card = page.getByRole("listitem").filter({ hasText: TOPIC });
    await card.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(card.getByRole("button", { name: "Tap again: removes it and its mistakes" })).toBeVisible();
    await card.getByRole("button", { name: "Tap again: removes it and its mistakes" }).click();
    await expect(card).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
