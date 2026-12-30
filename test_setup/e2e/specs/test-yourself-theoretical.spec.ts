import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Generate Questions calls an AI model, so it is only checked for visibility and state, never pressed.
// Submitting with an empty Topic stops at validation and never reaches the model.
// Generate more, the answer/grade cards and the draft reset are only shown after a model run, so they are not exercised.

test.describe("/test-yourself/theoretical", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e310");
  });

  test("the page loads and shows the session list with its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("header").getByRole("button", { name: "New session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the session list shows its empty state or existing sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    // Sessions persist between runs for this seeded account, so accept either state.
    const empty = page.getByText("No sessions yet. Start a new one to begin.", { exact: true });
    const rows = page.getByRole("list").getByRole("listitem");
    await expect(empty.or(rows.first())).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("New session opens the theoretical form with its fields and an enabled Generate button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByRole("button", { name: "All sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible();
    await expect(page.getByText("Number of Questions", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Generate Questions", exact: true })).toBeEnabled();
    await expect(page.getByText("No questions yet", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty Topic shows a validation message and the form stays put", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });

    const postsDuringSubmit: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") postsDuringSubmit.push(request.url());
    });

    await page.getByRole("button", { name: "Generate Questions", exact: true }).click();
    await expect(page.getByText("Topic is required", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible();
    expect(postsDuringSubmit, "a blocked submit must not send a request").toEqual([]);
    await expectHealthy(page, problems);
  });

  test("the More options panel opens and shows the question type, difficulty and context fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });

    await page.getByText("More options", { exact: true }).click();
    await expect(page.getByText("Question Type", { exact: true })).toBeVisible();
    await expect(page.getByText("Difficulty", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Preparing for", { exact: true })).toHaveValue("High-Tech Enterprise Interview");
    await expectHealthy(page, problems);
  });

  test("an example topic chip fills the Topic field without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });

    await page.getByRole("group", { name: "Example topics" }).getByRole("button", { name: "Incident response", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toHaveValue("Incident response");
    await expectHealthy(page, problems);
  });

  test("the empty result shows a sample question labelled as not generated", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByText("No questions yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("(sample, not generated)", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the All sessions button returns to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/test-yourself/theoretical");
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "All sessions", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your question set sessions", exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
