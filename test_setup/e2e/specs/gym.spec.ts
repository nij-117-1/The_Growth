import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. Goal picks are saved to the fake account; no AI is called on this page.

test.describe("/gym", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e103");
  });

  test("the page loads and shows its heading, daily session and areas", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym");
    await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Daily brain session", level: 2 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open session" })).toHaveAttribute("href", "/think/session");
    await expect(page.getByRole("heading", { name: "Or choose an area", level: 2 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("today's pick shows one exercise and Show another changes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym");
    const pickHeading = page.locator("#gym-today");
    await expect(pickHeading).toBeVisible();
    const first = await pickHeading.textContent();
    await expect(page.getByRole("link", { name: "Start", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Show another" }).click();
    await expect.poll(async () => pickHeading.textContent()).not.toBe(first);
    await expectHealthy(page, problems);
  });

  test("the goal finder opens, takes fake choices and saves them", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym");
    // The goal form is closed at first, so the opener is always there to wait for.
    await page.getByRole("button", { name: /Choose my goals|Change/ }).click();
    const form = page.getByRole("form", { name: "Make it fit you" });
    await expect(form).toBeVisible();
    // The chips are visually hidden inputs inside labels, so click the visible chip text.
    await form.getByText("Clear thinking", { exact: true }).click();
    await form.getByText("drawing", { exact: true }).click();
    await form.getByText("10 min", { exact: true }).click();
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/Picked for:.*Clear thinking/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the four area cards link to their app pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym");
    const areas = page.getByRole("heading", { name: "Or choose an area" }).locator("xpath=following-sibling::ul[1]");
    await expect(areas.getByRole("link", { name: /^Create/ })).toHaveAttribute("href", "/create");
    await expect(areas.getByRole("link", { name: /^Studio/ })).toHaveAttribute("href", "/create/studio");
    await expect(areas.getByRole("link", { name: /^Think/ })).toHaveAttribute("href", "/think");
    await expect(areas.getByRole("link", { name: /^Feel/ })).toHaveAttribute("href", "/personal/feel");
    await expectHealthy(page, problems);
  });

  test("the progress link opens My progress and the practice line is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym");
    await expect(
      page.getByText(/New here\? Just press Start\.|You practised on \d+ days? this week\./),
    ).toBeVisible();
    await page.getByRole("link", { name: "My progress" }).click();
    await expect(page).toHaveURL(/\/gym\/progress/);
    await expect(page.getByRole("heading", { name: "My progress", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
