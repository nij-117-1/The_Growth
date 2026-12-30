import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/how-to-be-1-percent";
// Fake subject name. Reused across runs, so the setup only adds it once.
const SUBJECT = "E2E Sample Subject Percent";

/**
 * This account has no active master subject, so the page asks for one first. Adds the fake
 * subject on the Learn page if needed and selects it. Does not call any model.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto(ROUTE);
  const needsSubject = page.getByText("Choose a master subject first", { exact: false });
  if (!(await needsSubject.isVisible())) return;

  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: SUBJECT });
  if ((await card.count()) === 0) {
    await page.locator("#main-content").getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await page.getByLabel("Name").fill(SUBJECT);
    // exact: the Next.js dev overlay has a button whose name also contains "Next".
  await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add" }).click();
    card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible();
  }
  await card.getByRole("button", { name: /Select and continue|Open dashboard/ }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe("/learn/how-to-be-1-percent", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e170");
    await ensureActiveSubject(page);
  });

  test("the page loads and shows its heading and the start form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "How to Be 1%", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Start a new path" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How a path works" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form is prefilled with the active subject and is ready to submit", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByLabel("What do you want to become great at?")).toHaveValue(SUBJECT);
    await expect(page.getByRole("button", { name: "Start coaching" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0);
  });

  test("a field link from another page fills the start form with that field", async ({ page }) => {
    await page.goto(`${ROUTE}?field=${encodeURIComponent("Sample Pottery")}`);
    await expect(page.getByLabel("What do you want to become great at?")).toHaveValue("Sample Pottery");
  });

  test("submitting an empty form shows the errors and does not start a path", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("What do you want to become great at?").fill("");
    await page.getByRole("button", { name: "Start coaching" }).click();
    await expect(page.getByText("Tell the coach the field you want to master")).toBeVisible();
    await expect(page.getByText("Choose your current level")).toBeVisible();
    await expect(page.getByText("Choose how many hours a week you can give")).toBeVisible();
    await expect(page).not.toHaveURL(/session=/);
  });

  test("the level and hours choices can be picked on screen", async ({ page }) => {
    await page.goto(ROUTE);
    const intermediate = page.getByRole("button", { name: "Intermediate", exact: true });
    await intermediate.click();
    await expect(intermediate).toHaveAttribute("aria-pressed", "true");
    const fiveHours = page.getByRole("button", { name: "5 hours", exact: true });
    await fiveHours.click();
    await expect(fiveHours).toHaveAttribute("aria-pressed", "true");
    // The two groups are separate: picking hours keeps the level choice.
    await expect(intermediate).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Beginner", exact: true }).click();
    await expect(page.getByRole("button", { name: "Beginner", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(intermediate).toHaveAttribute("aria-pressed", "false");
  });

  // Not covered: starting a path, the coach chat, the plan tabs, saved paths and delete.
  // Each one calls the coach model, and this account has no saved path to open.
});
