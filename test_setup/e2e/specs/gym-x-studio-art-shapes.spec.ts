import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTERS = [
  "Draw a kettle using only circles, boxes and cylinders.",
  "Draw a chair as a set of boxes first, then add detail.",
  "Fill a page with 20 boxes tilted in different directions.",
  "Build a cat from five simple shapes.",
  "Draw three fruits as spheres and ellipses, overlapping.",
];

test.describe("/gym/x/studio-art-shapes", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e129");
  });

  test("the page loads and shows the Shape drills heading and length", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-art-shapes");
    await expect(page.getByRole("heading", { level: 1, name: "Shape drills" })).toBeVisible();
    await expect(page.getByText("Build objects from simple shapes.", { exact: false })).toBeVisible();
    await expect(page.getByText("About 10 minutes.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link goes to Drawing and art", async ({ page }) => {
    await page.goto("/gym/x/studio-art-shapes");
    const back = page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Drawing and art" });
    await expect(back).toHaveAttribute("href", "/create/studio/art");
  });

  test("a starter task is shown and Another task changes it to a different starter", async ({ page }) => {
    await page.goto("/gym/x/studio-art-shapes");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const before = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(before);

    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(after);
  });

  test("the attempt box and photo input are both offered, and submit needs something to send", async ({ page }) => {
    await page.goto("/gym/x/studio-art-shapes");
    const attempt = page.getByLabel("Your attempt");
    await expect(attempt).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    await attempt.fill("Kettle: a circle body, a box handle and a cylinder spout.");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    // "Get AI feedback" sends the attempt to a model, so it is only checked for being enabled, not clicked.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });

  test("Save only stores an attempt in Past attempts, and it can be deleted with two taps", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-art-shapes");
    const note = "E2E kettle drill: circle body, box handle, cylinder spout.";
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

  test("the Past attempts panel shows its first-run message or saved attempts", async ({ page }) => {
    await page.goto("/gym/x/studio-art-shapes");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The account may already have attempts from earlier runs, so accept either state.
    const empty = aside.getByText("Nothing saved yet. Your first attempt will appear here.");
    const list = aside.locator("details");
    await expect(empty.or(list.first())).toBeVisible();
  });
});
