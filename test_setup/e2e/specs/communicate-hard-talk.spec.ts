import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Unique fake topic per run, so plans from earlier runs do not clash with this one. */
const RUN = Date.now().toString(36);
const TOPIC = `Flatmate and the shared bills ${RUN}`;

const FAKE_PLAN = {
  about: TOPIC,
  calm: "Nervous. I will breathe out slowly and not start late at night.",
  them: "Tired after shifts. Wants to feel they are not being blamed.",
  say: "When the bills stay unpaid I feel stuck. Can we agree a time to check them?",
  agree: "A shared sheet for two weeks. If it gets heated, I will ask to stop and come back tomorrow.",
};

test.describe("/communicate/hard-talk", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e055");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    await expect(page.getByRole("heading", { name: "Hard conversation", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Calm down, understand them, find your words, rehearse, then have the talk.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the five steps and a follow-up date, and Save stays off until About is filled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    await expect(page.getByRole("heading", { name: "New plan", exact: true })).toBeVisible({ timeout: 20_000 });
    for (const label of [
      /1\. What is it about, and with whom\?/,
      /2\. Calm down first/,
      /3\. Their side/,
      /4\. Your words/,
      /5\. What would you accept/,
    ]) {
      await expect(page.getByLabel(label)).toBeVisible();
    }
    await expect(page.getByLabel(/What is it about, and with whom\?/)).toHaveAttribute("placeholder", /No real names/);
    await expect(page.getByLabel("Ask me how it went on")).not.toHaveValue("");

    const save = page.getByRole("button", { name: "Save plan", exact: true });
    await expect(save).toBeDisabled();
    await page.getByLabel(/What is it about, and with whom\?/).fill(TOPIC);
    await expect(save).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saving a plan shows it under Your plans and clears the form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    await expect(page.getByLabel(/What is it about, and with whom\?/)).toBeVisible({ timeout: 20_000 });

    await page.getByLabel(/What is it about, and with whom\?/).fill(FAKE_PLAN.about);
    await page.getByLabel(/Calm down first/).fill(FAKE_PLAN.calm);
    await page.getByLabel(/Their side/).fill(FAKE_PLAN.them);
    await page.getByLabel(/Your words/).fill(FAKE_PLAN.say);
    await page.getByLabel(/What would you accept/).fill(FAKE_PLAN.agree);
    await page.getByRole("button", { name: "Save plan", exact: true }).click();

    await expect(page.getByRole("status").filter({ hasText: "Plan saved." })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel(/What is it about, and with whom\?/)).toHaveValue("");
    const plan = page.locator("details").filter({ hasText: TOPIC });
    await expect(plan).toHaveCount(1);
    await expect(plan.locator("summary")).toContainText("Follow-up");
    await expectHealthy(page, problems);
  });

  test("opening a plan shows its steps, and Edit fills the form back in", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    await expect(page.getByRole("heading", { name: "Your plans", exact: true })).toBeVisible({ timeout: 20_000 });

    const plan = page.locator("details").filter({ hasText: TOPIC }).first();
    await expect(plan).toBeVisible({ timeout: 20_000 });
    await plan.locator("summary").click();
    await expect(plan.getByRole("heading", { name: "Their side: what might they feel and need?" })).toBeVisible();
    await expect(plan.getByText(FAKE_PLAN.them)).toBeVisible();

    await plan.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Edit plan", exact: true })).toBeVisible();
    await expect(page.getByLabel(/What is it about, and with whom\?/)).toHaveValue(TOPIC);
    await expect(page.getByLabel(/Their side/)).toHaveValue(FAKE_PLAN.them);
    await page.getByRole("button", { name: "Cancel edit", exact: true }).click();
    await expect(page.getByRole("heading", { name: "New plan", exact: true })).toBeVisible();
    await expect(page.getByLabel(/What is it about, and with whom\?/)).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("Delete needs a second tap, and the plan is removed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    const plan = page.locator("details").filter({ hasText: TOPIC }).first();
    await expect(plan).toBeVisible({ timeout: 20_000 });
    // The Delete button sits inside the collapsed <details>, so open the plan first.
    await plan.locator("summary").click();

    await plan.getByRole("button", { name: /^Delete/ }).click();
    const armed = plan.getByRole("button", { name: /Tap again to delete/ });
    await expect(armed).toBeVisible();
    await armed.click();

    await expect(page.getByRole("status").filter({ hasText: "Plan deleted." })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("details").filter({ hasText: TOPIC })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the rehearse and calm-down links point to the right pages, and the AI note is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/hard-talk");
    await expect(page.getByRole("link", { name: "Calm down: breathe", exact: true })).toHaveAttribute("href", "/personal/feel/pause", { timeout: 20_000 });
    await expect(page.getByText(/Only “Rehearse” sends data to the AI model/)).toBeVisible();
    // "Rehearse" is a link to a model-backed page. Its href is checked here, but it is not clicked.
    // Plans are deleted by an earlier test in this file, so the account may have none left.
    // Count by DOM, because links inside a closed <details> are hidden from role locators.
    const rehearse = page.locator('a[href^="/communicate/everyday-talk?plan="]');
    if ((await rehearse.count()) > 0) {
      await expect(rehearse.first()).toHaveText("Rehearse");
    } else {
      await expect(page.getByText("No plans yet", { exact: true })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
