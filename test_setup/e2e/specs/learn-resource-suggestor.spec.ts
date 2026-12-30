import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Buttons that would send a prompt to an AI model ("Search & Suggest", "Suggest Resources",
// "Regenerate", refine buttons, "Save", "Mark done") are never clicked here.

test.describe("/learn/resource-suggestor", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e181");
  });

  test("the page loads and shows its heading and form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/resource-suggestor");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Resource Suggestor", exact: true })).toBeVisible();
    await expect(page.getByLabel("What you already know")).toBeVisible();
    await expect(page.getByLabel("What you want to learn")).toBeVisible();
    await expect(page.getByText("Preferred Format", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Search & Suggest", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state explains the result before any run", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    await expect(page.getByText("Your reading path appears here", { exact: true })).toBeVisible();
    await expect(page.getByText("You get a short path summary", { exact: false })).toBeVisible();
  });

  test("an example start fills the fields and does not run the suggestor", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    await page.getByRole("button", { name: "Statistics to causal inference" }).first().click();

    await expect(page.getByLabel("What you already know")).toHaveValue("Statistics basics");
    await expect(page.getByLabel("What you want to learn")).toHaveValue("Causal inference");
    await expect(page.getByRole("button", { name: "Search & Suggest", exact: true })).toBeEnabled();
    await expect(page.getByText("No resources yet", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Your reading path appears here", { exact: true })).toBeVisible();
  });

  test("the two search modes switch the selected mode and the submit label", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    const webMode = page.getByRole("button", { name: /Web search/ });
    const aiMode = page.getByRole("button", { name: /AI only/ });

    await expect(webMode).toHaveAttribute("aria-pressed", "true");
    await expect(aiMode).toHaveAttribute("aria-pressed", "false");

    await aiMode.click();
    await expect(aiMode).toHaveAttribute("aria-pressed", "true");
    await expect(webMode).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: "Suggest Resources", exact: true })).toBeEnabled();
    await expect(page.getByText("Nothing is searched.", { exact: false })).toBeVisible();

    await webMode.click();
    await expect(page.getByRole("button", { name: "Search & Suggest", exact: true })).toBeEnabled();
  });

  test("typed background and goal are kept in the form fields", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    // Wait until the draft has loaded: typing before that is overwritten by the stored draft.
    await page.waitForLoadState("networkidle");
    const known = page.getByLabel("What you already know");
    const goal = page.getByLabel("What you want to learn");

    await known.fill("Fake Spreadsheet Basics");
    await goal.fill("Fake Data Pipelines");
    await expect(known).toHaveValue("Fake Spreadsheet Basics");
    await expect(goal).toHaveValue("Fake Data Pipelines");

    // Drafts are written to localStorage after a short debounce. Wait for the write before reloading.
    await page.waitForFunction(
      () => (window.localStorage.getItem("learning.resource-suggestor.suggest.v1") ?? "").includes("Fake Data Pipelines"),
    );
    await page.reload();
    await expect(page.getByLabel("What you want to learn")).toHaveValue("Fake Data Pipelines");
  });

  test("an empty goal shows a validation error and does not run", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    await page.waitForLoadState("networkidle");
    const goal = page.getByLabel("What you want to learn");
    await goal.fill("");
    await expect(goal).toHaveValue("");
    await page.getByRole("button", { name: "Search & Suggest", exact: true }).click();

    await expect(page.getByText("Target topic is required", { exact: false })).toBeVisible();
    await expect(page.getByText("Your reading path appears here", { exact: true })).toBeVisible();
  });

  test("the history panel opens and shows its empty text", async ({ page }) => {
    await page.goto("/learn/resource-suggestor");
    const history = page.locator("details").filter({ hasText: "History" });
    await history.locator("summary").click();
    await expect(page.getByText("Runs you generate appear here", { exact: false })).toBeVisible();
    await expect(page.getByText("0 of 10")).toBeVisible();
  });
});
