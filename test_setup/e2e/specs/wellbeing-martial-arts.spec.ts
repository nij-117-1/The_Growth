import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * "Make today's session" calls an AI model, so it is only checked for being enabled or disabled and
 * is never clicked. "I passed this" is only checked (it is disabled until a technique is drilled),
 * never clicked.
 */
test.describe("/wellbeing/martial-arts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e349");
  });

  test("the page loads and shows its heading and safety note", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    await expect(page.getByRole("heading", { name: "Boxing Coach", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("note")).toContainText("This teaches boxing movement. It does not prepare you to defend yourself");
    await expectHealthy(page, problems);
  });

  test("first run shows the check-in form with pain, minutes and the session button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    const section = page.getByRole("region", { name: "Today's session" });
    await expect(section.getByRole("heading", { name: "Today's session", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(section.getByText("Anything hurting today?")).toBeVisible();
    for (const level of ["none", "mild", "sharp"]) {
      await expect(section.getByText(level, { exact: true })).toBeVisible();
    }
    await expect(section.getByText("Minutes", { exact: true })).toBeVisible();
    for (const m of [10, 20, 30, 45]) {
      await expect(section.getByLabel(`${m} minutes`, { exact: true })).toBeAttached();
    }
    // Checked for being enabled only. Not clicked: it calls an AI model.
    await expect(section.getByRole("button", { name: "Make today's session" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Keep the current session" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("mild pain asks where it hurts; sharp pain blocks the session and shows the rest message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    const section = page.getByRole("region", { name: "Today's session" });
    await expect(section.getByText("Anything hurting today?")).toBeVisible({ timeout: 20_000 });

    await section.getByText("mild", { exact: true }).click();
    const where = section.getByLabel("Where does it hurt?");
    await expect(where).toBeVisible();
    await where.fill("right wrist");
    await expect(where).toHaveValue("right wrist");

    await section.getByText("sharp", { exact: true }).click();
    await expect(section.getByRole("alert")).toContainText("Do not train with sharp pain.");
    await expect(section.getByRole("button", { name: "Make today's session" })).toBeDisabled();
    await expect(section.getByText("Minutes", { exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the red-flag checkbox stops the session with a doctor message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    const section = page.getByRole("region", { name: "Today's session" });
    await expect(section.getByText("Anything hurting today?")).toBeVisible({ timeout: 20_000 });

    await section.getByRole("checkbox", { name: /Chest pain, dizziness, fainting/ }).check();
    await expect(section.getByRole("alert")).toBeVisible();
    await expect(section.getByRole("button", { name: "Make today's session" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the technique path lists stages and opens a technique with its pass test", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    const path = page.getByRole("complementary", { name: "Technique path" });
    await expect(path.getByRole("heading", { name: "Solo Boxing", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(path.getByText(/of \d+ passed by self-check/)).toBeVisible();
    await expect(path.getByText("Stage 1: Base")).toBeVisible();
    await expect(path.getByText("Stage 4: Defence and flow")).toBeVisible();

    // Stages are <details>; the technique <details> sit inside them. The stage with the next technique starts open.
    const first = path.locator("details details").first();
    await first.locator("summary").click();
    await expect(first.getByText("Pass test:")).toBeVisible();
    await expect(first.getByRole("heading", { name: "Cues" })).toBeVisible();
    // A technique must be drilled in a finished session before it can be passed: not clicked here.
    await expect(first.getByRole("button", { name: /I passed this/ })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the next-step card shows progress and the first technique to pass", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    const next = page.getByRole("region", { name: "Your next step" });
    await expect(next.getByRole("heading", { name: "Your next step", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(next.getByRole("progressbar", { name: "Techniques passed by self-check" })).toBeAttached();
    await expect(next.getByText(/\d+ of \d+ passed by self-check/)).toBeVisible();
    await expect(next.getByText("Self-check:")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the links to the practice log and the stance photo check are present", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/wellbeing/martial-arts");
    await expect(page.getByRole("link", { name: "Round timer and practice log" })).toHaveAttribute("href", "/organise/practice-log", { timeout: 20_000 });
    await expect(page.getByRole("link", { name: "Check your stance with a photo" })).toHaveAttribute("href", "/create/visual-feedback");
    await expectHealthy(page, problems);
  });
});
