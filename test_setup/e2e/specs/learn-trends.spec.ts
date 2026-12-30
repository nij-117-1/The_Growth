import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/trends", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e200");
  });

  test("the page loads, shows its heading and the first-run empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/trends");
    await expect(page.getByRole("heading", { name: "Trends & Latest News" }).first()).toBeVisible();
    await expect(page.getByText("No news yet", { exact: true })).toBeVisible();
    await expect(page.getByText(/Pick a topic and a time window/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Try “Artificial intelligence” for the past week" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the form shows the topic field, example topics, time windows and the latest-news option", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/trends");
    await expect(page.getByRole("textbox", { name: "Topic" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Artificial intelligence", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Renewable energy", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Cybersecurity", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Electric vehicles", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: /^Past day/ })).toBeEnabled();
    await expect(page.getByRole("button", { name: /^Past week/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /^Past month/ })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: /^Past year/ })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("checkbox", { name: /Latest news only/ })).toBeChecked();
    await expect(page.getByRole("button", { name: "Find latest news" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("clicking an example topic fills the topic field, and a time window can be chosen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/trends");
    await page.getByRole("button", { name: "Cybersecurity", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Topic" })).toHaveValue("Cybersecurity");
    await page.getByRole("button", { name: /^Past month/ }).click();
    await expect(page.getByRole("button", { name: /^Past month/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /^Past week/ })).toHaveAttribute("aria-pressed", "false");
    await expectHealthy(page, problems);
  });

  test("turning off latest-news changes the note about what is sent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/trends");
    await expect(page.getByText(/with “latest news” added/)).toBeVisible();
    await page.getByRole("checkbox", { name: /Latest news only/ }).uncheck();
    await expect(page.getByText(/your topic as typed/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a topic under 2 characters is rejected with a message, and no search runs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/trends");
    await page.getByRole("textbox", { name: "Topic" }).fill("A");
    await page.getByRole("button", { name: "Find latest news" }).click();
    await expect(page.getByText("Enter a topic (at least 2 characters)")).toBeVisible();
    await expect(page.getByText("No news yet", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
