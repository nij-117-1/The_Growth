import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/counter-countdown is an old link: the page redirects to /tasks/counters.
test.describe("/tools/counter-countdown", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e339");
  });

  test("the old link redirects to Counter & Countdown in Tasks and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/counter-countdown");
    await expect(page).toHaveURL(/\/tasks\/counters$/);
    await expect(page.getByRole("heading", { name: "Counter & Countdown" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Counter$/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Countdown/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Counter tab shows its add form or its examples", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/counter-countdown");
    await page.getByRole("tab", { name: /^Counter$/ }).click();
    await expect(
      page
        .getByLabel("What are you counting?")
        .or(page.getByRole("button", { name: /^New counter$/ }))
        .or(page.getByText("No counters yet. Add your own above, or start with one of these."))
        .first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Countdown tab shows its add form or its examples", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/counter-countdown");
    await page.getByRole("tab", { name: /^Countdown/ }).click();
    await expect(
      page
        .getByLabel("Countdown name")
        .or(page.getByRole("button", { name: /^New countdown$/ }))
        .or(page.getByText("No countdowns yet. Add your own above, or start with one of these."))
        .first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding a counter through the old link shows it with its target", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/counter-countdown");
    await page.getByRole("tab", { name: /^Counter$/ }).click();

    const name = `Tools link glasses ${Date.now()}`;
    if (!(await page.getByLabel("What are you counting?").isVisible())) {
      await page.getByRole("button", { name: /^New counter$/ }).click();
    }
    await page.getByLabel("What are you counting?").fill(name);
    await page.getByLabel("Target", { exact: true }).fill("4");
    await page.getByRole("button", { name: "Add counter" }).click();

    await expect(page.getByText(`Added ${name}`)).toBeVisible();
    const card = page.locator('[data-slot="card"]').filter({ hasText: name });
    await expect(card.getByText("4 to go", { exact: true })).toBeVisible();
    await expect(card.getByText("of 4", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding a countdown through the old link shows a ready timer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/counter-countdown");
    await page.getByRole("tab", { name: /^Countdown/ }).click();

    const name = `Tools link read ${Date.now()}`;
    if (!(await page.getByLabel("Countdown name").isVisible())) {
      await page.getByRole("button", { name: /^New countdown$/ }).click();
    }
    await page.getByLabel("Countdown name").fill(name);
    await page.getByLabel("Minutes", { exact: true }).fill("5");
    await page.getByRole("button", { name: "Add countdown" }).click();

    await expect(page.getByText(`Added ${name}`)).toBeVisible();
    const card = page.locator('[data-slot="card"]').filter({ hasText: name });
    await expect(card.getByRole("timer")).toHaveAttribute("aria-label", new RegExp(`${name} time left`));
    await expect(card.getByText("Ready", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
