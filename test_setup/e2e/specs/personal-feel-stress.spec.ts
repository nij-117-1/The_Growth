import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/feel/stress (Stressed now: breathe, sort worries, pick one).
// Nothing here calls an AI model. Worries typed on this page are not saved; picking one logs a drill action.
// Unique per run so text from earlier runs never matches.
const RUN_TAG = `E2E fake stress ${Date.now()}`;
const WORRY_ACT = `${RUN_TAG}: the report is due on Friday.`;
const WORRY_LET_GO = `${RUN_TAG}: the neighbour's dog barks at night.`;

test.describe("/personal/feel/stress", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e252");
  });

  test("the page loads with its heading, breathing steps and help", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/stress");
    await expect(page.getByRole("heading", { level: 1, name: "Stressed now" })).toBeVisible();
    await expect(page.getByText("Breathe, sort, pick one thing. About 5 minutes. Nothing you type here is saved.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Slow breathing" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start 2-minute timer" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByText("This is practice, not therapy.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("empty state: no worries yet, and Add stays disabled until something is typed", async ({ page }) => {
    await page.goto("/personal/feel/stress");
    await expect(page.getByRole("heading", { name: "What is on your mind?" })).toBeVisible();
    const add = page.getByRole("button", { name: "Add", exact: true });
    await expect(add).toBeDisabled();
    await expect(page.getByRole("heading", { name: "Pick one. The rest can wait." })).toHaveCount(0);
    await page.getByLabel("One worry").fill("   ");
    await expect(add).toBeDisabled();
  });

  test("adding a worry lists it, clears the field and offers the two sort choices", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/stress");
    await page.getByLabel("One worry").fill(WORRY_ACT);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(WORRY_ACT, { exact: true })).toBeVisible();
    await expect(page.getByLabel("One worry")).toHaveValue("");
    const sort = page.getByRole("group", { name: `Sort: ${WORRY_ACT}` });
    await expect(sort.getByText("I can act")).toBeVisible();
    await expect(sort.getByText("Let go for now")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("sorting a worry as I can act offers it to pick, and picking shows the first step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/stress");
    await page.getByLabel("One worry").fill(WORRY_ACT);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByLabel("One worry").fill(WORRY_LET_GO);
    await page.getByRole("button", { name: "Add", exact: true }).click();

    await page.getByRole("group", { name: `Sort: ${WORRY_ACT}` }).getByText("I can act").click();
    await page.getByRole("group", { name: `Sort: ${WORRY_LET_GO}` }).getByText("Let go for now").click();

    const pick = page.locator("section").filter({ hasText: "Pick one. The rest can wait." });
    await expect(pick).toBeVisible();
    await pick.getByText(WORRY_ACT, { exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Now do the first small step of:" }))
      .toHaveText(`Now do the first small step of: ${WORRY_ACT.replace(/\.$/, "")}. Ten minutes is enough to begin.`);
    await expect(pick.getByText(WORRY_LET_GO, { exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the two-minute breathing timer starts and stops", async ({ page }) => {
    await page.goto("/personal/feel/stress");
    await page.getByRole("button", { name: "Start 2-minute timer" }).click();
    await expect(page.getByRole("button", { name: "Stop timer" })).toBeVisible();
    await expect(page.getByText(/^[01]:\d{2}$/)).toBeVisible();
    await page.getByRole("button", { name: "Stop timer" }).click();
    await expect(page.getByRole("button", { name: "Start 2-minute timer" })).toBeVisible();
  });

  test("a worry with danger words shows the help alert", async ({ page }) => {
    await page.goto("/personal/feel/stress");
    const worries = page.locator("section").filter({ hasText: "What is on your mind?" });
    const alert = worries.getByRole("alert");
    await expect(alert).toHaveCount(0);
    await page.getByLabel("One worry").fill(`${RUN_TAG}: I feel like I want to end it all.`);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(alert).toContainText("You matter, and you don't have to handle this alone.");
    await expect(alert.getByRole("list").first()).toBeVisible();
  });

  test("an example fills the field, and Choose a different one clears the pick", async ({ page }) => {
    await page.goto("/personal/feel/stress");
    await page.getByRole("button", { name: "The report is due Friday" }).click();
    await expect(page.getByLabel("One worry")).toHaveValue("The report is due Friday");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("group", { name: "Sort: The report is due Friday" }).getByRole("button", { name: "I can act" }).click();
    const pick = page.locator("section").filter({ hasText: "Pick one. The rest can wait." });
    await pick.getByRole("button", { name: "The report is due Friday" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Now do the first small step of:" }))
      .toHaveText("Now do the first small step of: The report is due Friday. Ten minutes is enough to begin.");
    await page.getByRole("button", { name: "Choose a different one" }).click();
    await expect(pick.getByRole("status")).toHaveText("");
    await expect(page.getByRole("button", { name: "Choose a different one" })).toHaveCount(0);
  });

  test("the progress line marks a step done once it is reached", async ({ page }) => {
    await page.goto("/personal/feel/stress");
    await expect(page.getByRole("list", { name: "Progress" }).getByText("Done:")).toHaveCount(0);
    await page.getByRole("button", { name: "Start 2-minute timer" }).click();
    await expect(page.getByRole("list", { name: "Progress" }).getByText("Done:")).toHaveCount(1);
  });
});
