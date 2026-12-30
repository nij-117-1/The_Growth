import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/start", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e294");
  });

  test("the page loads and shows its heading and short intro", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/start");
    await expect(page.getByRole("heading", { name: "Start here" })).toBeVisible();
    await expect(page.getByText("Say your goal once.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the goal form shows the goal field, minutes choices and kind of field choices", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/start");
    await expect(page.getByLabel("What do you want to become?")).toBeVisible();

    const minutes = page.getByLabel("Minutes per day");
    await expect(minutes).toBeVisible();
    await expect(minutes.locator("option")).toHaveText(["10 minutes", "20 minutes", "30 minutes", "60 minutes"]);

    const kind = page.getByLabel("Kind of field");
    await expect(kind).toBeVisible();
    await expect(kind.locator("option")).toHaveText([
      "Medicine and health care",
      "Sport and fitness",
      "Any other field",
    ]);
    await expect(page.getByRole("button", { name: "Save my goal" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("choosing a kind of field changes the example and shows its safety note", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/start");
    await page.getByLabel("Kind of field").selectOption({ label: "Sport and fitness" });
    await expect(page.getByLabel("What do you want to become?")).toHaveAttribute(
      "placeholder",
      "For example: Run 800 m at national level",
    );
    await expect(page.getByText("This does not replace a doctor.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("saving an empty goal shows the required message and does not save", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/start");
    await page.getByLabel("What do you want to become?").fill("");
    await page.getByRole("button", { name: "Save my goal" }).click();
    await expect(page.locator("p[role='alert']")).toHaveText("Write what you want to become.");
    await expect(page.getByText("Your goal is saved.", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("saving a goal confirms it, offers the next steps, and the saved goal is kept after reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/start");
    await page.getByLabel("What do you want to become?").fill("Run 800 m at national level");
    await page.getByLabel("Kind of field").selectOption({ label: "Sport and fitness" });
    await page.getByLabel("Minutes per day").selectOption({ label: "20 minutes" });
    await page.getByRole("button", { name: "Save my goal" }).click();

    // The QA dev server recompiles after edits, so the save can take longer than the default wait.
    await expect(page.getByText("Your goal is saved. Pick your next step.")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("link", { name: "Go to today's training" })).toHaveAttribute("href", "/path");
    await expect(page.getByRole("link", { name: "Add the stages of your path" })).toHaveAttribute("href", "/path/map");
    await expect(page.getByRole("link", { name: "Do a short Mind Gym exercise" })).toHaveAttribute("href", "/gym");

    await page.reload();
    await expect(page.getByLabel("What do you want to become?")).toHaveValue("Run 800 m at national level");
    await expect(page.getByLabel("Kind of field")).toHaveValue("sport");
    await expect(page.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute("href", "/dashboard");
    await expectHealthy(page, problems);
  });

  // Not exercised: the next-step links are only checked for their target.
  // No AI control exists on this page, so nothing here calls a model.
});
