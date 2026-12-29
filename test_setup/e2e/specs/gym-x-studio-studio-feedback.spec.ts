import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-art-feedback";
const HEADING = "Get feedback: Drawing and art";
const SAMPLE_ATTEMPT = "E2E sample: a teapot drawn in soft window light, with the shadow kept simple.";

test.describe("/gym/x/studio-[studio]-feedback", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e124");
  });

  test("the page loads and shows its heading, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: HEADING })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Drawing and art" })).toHaveAttribute("href", /\/create\/studio\/art/);
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task shows a different starter task", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).toBeVisible();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
  });

  test("the AI buttons are visible, and submit stays disabled until there is an attempt", async ({ page }) => {
    await page.goto(ROUTE);
    // Shown but NOT clicked: these call the AI model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();

    await page.getByLabel("Your attempt").fill(SAMPLE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });

  test("saving an attempt lists it under Past attempts, and it can be deleted", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(SAMPLE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeAttached();

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details").filter({ hasText: "E2E sample: a teapot" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry).toContainText(SAMPLE_ATTEMPT);

    // Two taps: the first asks for confirmation, the second deletes.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(aside.locator("details").filter({ hasText: "E2E sample: a teapot" })).toHaveCount(0);
  });

  test("the photo input is offered with its not-saved note", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByLabel("Photo of your work (optional)")).toBeVisible();
    await expect(page.getByText("The photo is sent to the AI for feedback and is not saved.")).toBeVisible();
  });

  test("an unknown studio shows the not-found page", async ({ page }) => {
    const response = await page.goto("/gym/x/studio-nosuchstudio-feedback");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: HEADING })).toHaveCount(0);
  });
});
