import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/tasks/counters", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e296");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await expect(page.getByRole("heading", { name: "Counter & Countdown" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Counter$/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Countdown/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the counter tab offers examples when there are no counters", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Counter$/ }).click();
    const emptyNote = page.getByText("No counters yet. Add your own above, or start with one of these.");
    if (await emptyNote.isVisible()) {
      await expect(page.getByRole("button", { name: "8 glasses of water a day" })).toBeEnabled();
      await expect(page.getByRole("button", { name: "3 workouts a week" })).toBeEnabled();
      await expect(page.getByRole("button", { name: "100 push-ups in total" })).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });

  test("adding a counter shows it with its target and the number to go", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Counter$/ }).click();

    const name = `Journal lines ${Date.now()}`;
    const form = page.locator("form").filter({ has: page.getByLabel("What are you counting?") });
    if (!(await form.isVisible())) {
      await page.getByRole("button", { name: /^New counter$/ }).click();
    }
    await page.getByLabel("What are you counting?").fill(name);
    await page.getByLabel("Target", { exact: true }).fill("5");
    await page.getByRole("button", { name: "Add counter" }).click();

    await expect(page.getByText(`Added ${name}`)).toBeVisible();
    await expect(page.getByRole("progressbar", { name: `${name} progress` })).toBeVisible();
    const card = page.locator('[data-slot="card"]').filter({ hasText: name });
    await expect(card.getByText("5 to go", { exact: true })).toBeVisible();
    await expect(card.getByText("of 5", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("tapping add raises the count and the number to go", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Counter$/ }).click();

    const name = `Walks ${Date.now()}`;
    if (!(await page.getByLabel("What are you counting?").isVisible())) {
      await page.getByRole("button", { name: /^New counter$/ }).click();
    }
    await page.getByLabel("What are you counting?").fill(name);
    await page.getByLabel("Target", { exact: true }).fill("3");
    await page.getByRole("button", { name: "Add counter" }).click();

    const add = page.getByRole("button", { name: `Add 1 to ${name}` });
    await expect(add).toBeVisible();
    await add.click();
    await expect(page.getByRole("progressbar", { name: `${name} progress` })).toHaveAttribute("aria-valuenow", "1");
    const card = page.locator('[data-slot="card"]').filter({ hasText: name });
    await expect(card.getByText("2 to go", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the counter form rejects a blank name and a bad target", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Counter$/ }).click();
    if (!(await page.getByLabel("What are you counting?").isVisible())) {
      await page.getByRole("button", { name: /^New counter$/ }).click();
    }

    await page.getByRole("button", { name: "Add counter" }).click();
    await expect(page.getByText("Give the counter a name.", { exact: true })).toBeVisible();

    await page.getByLabel("What are you counting?").fill("Bad target test");
    await page.getByLabel("Target", { exact: true }).fill("abc");
    await page.getByRole("button", { name: "Add counter" }).click();
    await expect(page.getByText("Target must be a whole number from 1 to 100000.", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the countdown tab starts a countdown and shows it as running", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Countdown/ }).click();

    const name = `Stretch ${Date.now()}`;
    if (!(await page.getByLabel("Countdown name").isVisible())) {
      await page.getByRole("button", { name: /^New countdown$/ }).click();
    }
    await page.getByLabel("Countdown name").fill(name);
    await page.getByLabel("Minutes", { exact: true }).fill("2");
    await page.getByRole("button", { name: "Add countdown" }).click();

    await expect(page.getByText(`Added ${name}`)).toBeVisible();
    await page.getByRole("button", { name: `Start ${name}` }).click();
    await expect(page.getByRole("button", { name: `Pause ${name}` })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Countdown \(\d+ running\)/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a running countdown stays visible in the timers strip on the Counter tab", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/counters");
    await page.getByRole("tab", { name: /^Countdown/ }).click();

    const name = `Strip ${Date.now()}`;
    if (!(await page.getByLabel("Countdown name").isVisible())) {
      await page.getByRole("button", { name: /^New countdown$/ }).click();
    }
    await page.getByLabel("Countdown name").fill(name);
    await page.getByLabel("Minutes", { exact: true }).fill("2");
    await page.getByRole("button", { name: "Add countdown" }).click();
    await page.getByRole("button", { name: `Start ${name}` }).click();

    await page.getByRole("tab", { name: /^Counter$/ }).click();
    const strip = page.getByRole("region", { name: "Timers" });
    await expect(strip.getByText(name, { exact: true })).toBeVisible();
    await expect(strip.getByRole("button", { name: `Pause ${name}` })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
