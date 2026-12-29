import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTERS = [
  "Someone realises they locked themselves out.",
  "A parcel arrives that was long awaited.",
  "Two people share the last slice of cake.",
  "A runner decides whether to keep going.",
  "A plant is watered for the first time in weeks.",
];

test.describe("/gym/x/studio-photo-shots", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e151");
  });

  test("the page loads and shows the Shot planner heading, blurb and length", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-photo-shots");
    await expect(page.getByRole("heading", { level: 1, name: "Shot planner" })).toBeVisible();
    await expect(page.getByText("Plan the shots of a short scene.", { exact: false })).toBeVisible();
    await expect(page.getByText("About 15 minutes.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link goes to Photo and film", async ({ page }) => {
    await page.goto("/gym/x/studio-photo-shots");
    const back = page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Photo and film" });
    await expect(back).toHaveAttribute("href", "/create/studio/photo");
  });

  test("a starter scene is shown and Another task changes it to a different scene", async ({ page }) => {
    await page.goto("/gym/x/studio-photo-shots");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const before = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(before);

    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(after);
  });

  test("this is a text-only exercise: attempt box offered, no photo input, submit needs text", async ({ page }) => {
    await page.goto("/gym/x/studio-photo-shots");
    const attempt = page.getByLabel("Your attempt");
    await expect(attempt).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    await attempt.fill("Shot 1: wide, the door with the lock. Shot 2: close, a hand on the handle.");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    // "Get AI feedback" sends the attempt to a model, so it is only checked for being enabled, not clicked.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    // "New AI task" asks a model for a new scene, so it is only checked for being enabled, not clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });

  test("Save only stores a shot plan in Past attempts, and it can be deleted with two taps", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-photo-shots");
    const run = Date.now().toString(36);
    const note = `E2E ${run} shots: wide, close, medium.`;
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();

    await expect(page.getByRole("status")).toHaveText("Saved.");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const saved = aside.locator("details").filter({ hasText: note.slice(0, 40) });
    await expect(saved).toHaveCount(1, { timeout: 15_000 });

    await saved.locator("summary").click();
    await saved.getByRole("button", { name: "Delete" }).click();
    await expect(saved.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await saved.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(aside.locator("details").filter({ hasText: note.slice(0, 40) })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("the Past attempts panel shows its heading and either the first-run message or saved plans", async ({ page }) => {
    await page.goto("/gym/x/studio-photo-shots");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The account may already have attempts from earlier runs, so accept either state.
    const empty = aside.getByText("Nothing saved yet. Your first attempt will appear here.");
    const list = aside.locator("details");
    await expect(empty.or(list.first())).toBeVisible();
  });
});
