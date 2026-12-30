import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { TEST_PASSWORD } from "../support/constants.mjs";

/** Same steps as support/session.ts, but waits for the login page to hydrate first: a click before that submits the form natively. */
async function signIn(page: import("@playwright/test").Page, username: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  // The QA dev server compiles on first use and the sync keeps it busy, so allow longer than the shared 20 s.
  await expect(page).not.toHaveURL(/\/login/, { timeout: 120_000 });
}

/** Waits for hydration before typing: the form inputs are controlled, so early input is reset. */
async function openSleep(page: import("@playwright/test").Page) {
  await page.goto("/personal/body/sleep");
  await page.waitForLoadState("networkidle");
}

test.describe("/personal/body/sleep", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e241");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    await expect(page.getByRole("heading", { name: "Sleep", exact: true })).toBeVisible();
    await expect(page.getByText(/Regular times help most\./)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the log, trend, bedtime and experiment sections", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    await expect(page.getByRole("heading", { name: "Log a night" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Last 4 weeks" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bedtime" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tonight's wind-down" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This week's experiment" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save night" })).toBeEnabled();
    // Empty or first-run state: depends on seeded nights, so accept either wording.
    await expect(
      page.getByText(/Nothing logged yet|No nights|h on \d+ nights?/).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("logging a night shows the hours and lists it under Your nights", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    const date = await page.getByLabel("Morning of").inputValue();
    await page.getByLabel("Went to bed").fill("23:00");
    await page.getByLabel("Woke up").fill("07:00");
    await page.getByRole("radio", { name: "Good", exact: true }).check({ force: true });
    await page.getByRole("button", { name: "Save night" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved: 8 hours." })).toBeVisible({ timeout: 30_000 });
    await page.getByText("Your nights", { exact: true }).click();
    await expect(page.getByText(`${date}: 23:00 to 07:00, 8 h`)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a target bedtime offers a wind-down calendar reminder 30 minutes earlier", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    const bedtime = page.getByLabel("Target bedtime (optional)");
    await bedtime.fill("22:30");
    await page.getByRole("button", { name: "Save bedtime" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Target bedtime saved: 22:30." })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Calendar reminder at 22:00" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the wind-down checklist items can be ticked", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    const screens = page.getByRole("checkbox", { name: "Screens away" });
    await expect(screens).toBeVisible();
    // Start unticked: an earlier run may have left it ticked, and ticking a ticked box sends nothing.
    const isSave = (response: import("@playwright/test").Response) => response.request().method() === "POST" && response.url().includes("/personal/body/sleep");
    if (await screens.isChecked()) {
      const cleared = page.waitForResponse(isSave);
      await screens.uncheck();
      await cleared;
    }
    // The tick shows at once, then the server saves it. Wait for the save before reloading.
    const saved = page.waitForResponse(isSave);
    await screens.check();
    await expect(screens).toBeChecked();
    await saved;
    // Ticks are saved for the day, so they survive a reload.
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Screens away" })).toBeChecked({ timeout: 30_000 });
    await expectHealthy(page, problems);
  });

  test("starting an experiment and ticking tonight counts a night", async ({ page }) => {
    const problems = watchPage(page);
    await openSleep(page);
    const start = page.getByRole("button", { name: "No phone in bed" });
    const undo = page.getByRole("button", { name: "Undo tonight" });
    const tonight = page.getByRole("button", { name: "I did it tonight" });
    const end = page.getByRole("button", { name: "End experiment" });
    // Start from a known state: if an experiment is already running, end it first.
    if (await end.isVisible()) {
      await end.click();
      const confirm = page.getByRole("button", { name: "Tap again to end it" });
      await expect(confirm).toBeVisible();
      await confirm.click();
      await expect(start).toBeVisible();
    }
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.getByText("No phone in bed", { exact: true })).toBeVisible();
    await expect(tonight).toBeVisible();
    await tonight.click();
    await expect(undo).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/1 of 5 nights, since/)).toBeVisible({ timeout: 30_000 });
    await expectHealthy(page, problems);
  });
});
