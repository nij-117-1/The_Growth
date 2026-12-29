import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-science-invention";
const FAKE_ATTEMPT = "E2E fake attempt: a lamp that charges from the desk";
const FAKE_MARK = "· E2E fake attempt";

/** Opens the page, waits for saved attempts to load, then removes only this spec's fake entries. */
async function openPage(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  const leftover = await past.locator("details").filter({ hasText: FAKE_MARK }).count();
  for (let i = 0; i < Math.min(leftover, 5); i++) {
    await removeFirstFakeEntry(past);
    await expect(past.locator("details").filter({ hasText: FAKE_MARK })).toHaveCount(leftover - i - 1);
  }
}

/** Deletes only the first entry that carries this spec's fake marker, with the two-tap confirm. */
async function removeFirstFakeEntry(past: Locator): Promise<void> {
  const entry = past.locator("details").filter({ hasText: FAKE_MARK }).first();
  const isOpen = await entry.evaluate((el) => (el as HTMLDetailsElement).open);
  if (!isOpen) await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete" }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
}

test.describe("/gym/x/studio-science-invention", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e155");
  });

  test("the page loads and shows its heading and first task", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("heading", { name: "Invention lab", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText("Invent a way to remember an umbrella.");
    await expectHealthy(page, problems);
  });

  test("shows the empty past-attempts state after fake entries are removed", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });

  test("Another task cycles to the next invention challenge", async ({ page }) => {
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Invent a tool for opening jars with one hand.");
  });

  test("Save only keeps a fake attempt and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const save = page.getByRole("button", { name: "Save only" });
    await expect(save).toBeDisabled();
    await page.getByLabel("Your attempt").fill(`${FAKE_ATTEMPT} ${FAKE_MARK}`);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText(FAKE_MARK).first()).toBeVisible();
    await past.getByText(FAKE_MARK).first().click();
    await expect(past.getByText(FAKE_ATTEMPT, { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the AI controls are shown and enabled, without calling a model", async ({ page }) => {
    await openPage(page);
    // "New AI task" and "Get AI feedback" call a model, so they are only checked, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await page.getByLabel("Your attempt").fill("E2E fake attempt text");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
  });

  test("Delete asks for a second tap before removing a fake attempt", async ({ page }) => {
    await openPage(page);
    await page.getByLabel("Your attempt").fill(`${FAKE_ATTEMPT} ${FAKE_MARK}`);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: FAKE_MARK }).first();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await expect(entry.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details").filter({ hasText: FAKE_MARK })).toHaveCount(0);
  });
});
