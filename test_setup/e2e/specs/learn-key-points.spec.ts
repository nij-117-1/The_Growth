import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The account keeps its sessions between runs, so rows named "New session" can already exist.
// The header button is the one inside the session list region, not the rows.
const newSessionButton = (page: Page) =>
  page
    .getByRole("region", { name: "Your key points sessions" })
    .locator("header")
    .getByRole("button", { name: "New session", exact: true });

test.describe("/learn/key-points", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e171");
  });

  test("the page loads and shows the session list heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/key-points");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your key points sessions" })).toBeVisible();
    await expect(newSessionButton(page)).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("creating a new session opens the key points form with the default topic", async ({ page }) => {
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();

    await expect(page.getByLabel("Topic", { exact: true })).toHaveValue("UI vs UX differences");
    await expect(page.getByText("Expertise Level", { exact: true })).toBeVisible();
    await expect(page.getByText("Explanation Style", { exact: true })).toBeVisible();
    await expect(page.getByText("Working in", { exact: false })).toBeVisible();
  });

  test("a new session starts with the empty state", async ({ page }) => {
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();

    await expect(page.getByText("No main points yet", { exact: true })).toBeVisible();
    await expect(page.getByText("Enter a topic and choose Show main points.", { exact: false })).toBeVisible();
  });

  test("an example topic fills the form in one tap, without running the model", async ({ page }) => {
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();

    await page.getByRole("button", { name: "Photosynthesis basics", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toHaveValue("Photosynthesis basics");
    await expect(page.getByRole("button", { name: "Show main points" })).toBeEnabled();
  });

  test("the show main points button is ready, without running the model", async ({ page }) => {
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();

    // Not clicked: it sends the topic to an AI model.
    const submit = page.getByRole("button", { name: "Show main points" });
    await expect(submit).toBeVisible();
    await expect(submit).toBeEnabled();
    await expect(page.getByText("AI-generated. Your topic and settings are sent to an AI model.", { exact: false })).toBeVisible();
  });

  test("the topic field accepts a new topic", async ({ page }) => {
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();

    const topic = page.getByLabel("Topic", { exact: true });
    await topic.fill("Photosynthesis basics");
    await expect(topic).toHaveValue("Photosynthesis basics");
  });

  test("a session can be renamed in the session list", async ({ page }) => {
    const name = `E2E Key Points ${Date.now()}`;
    await page.goto("/learn/key-points");
    await newSessionButton(page).click();
    await page.getByRole("button", { name: "All sessions" }).click();

    await expect(page.getByRole("heading", { name: "Your key points sessions" })).toBeVisible();
    await page.getByRole("button", { name: /^Rename / }).first().click();
    await page.getByLabel("Session name").fill(name);
    await page.getByRole("button", { name: "Save name" }).click();

    await expect(page.getByText(name, { exact: true })).toBeVisible();
  });
});
