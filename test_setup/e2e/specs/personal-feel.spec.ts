import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/feel", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e247");
  });

  test("the page loads and shows its heading and tagline", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel");
    await expect(page.getByRole("heading", { level: 1, name: "Feel" })).toBeVisible();
    await expect(page.getByText("Understand feelings and handle people well.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the front door asks how you feel, then offers a next step, a conversation practice and help", async ({ page }) => {
    await page.goto("/personal/feel");
    await expect(page.getByRole("heading", { level: 2, name: "How are you right now?" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Afraid" })).toBeAttached();
    await expect(page.getByRole("link", { name: "Write it down" })).toHaveAttribute("href", "/personal/feel/check-in");
    await expect(page.getByRole("link", { name: "Practise a conversation" })).toHaveAttribute("href", "/communicate/everyday-talk");
    await expect(page.getByText("This is practice, not therapy.")).toBeVisible();
  });

  test("the record shows what is saved, or a real example when nothing is", async ({ page }) => {
    await page.goto("/personal/feel");
    const record = page.getByRole("region", { name: "Your record" });
    await expect(record).toBeVisible();
    await expect(record.getByText(/Nothing saved yet\.|Last check-in:/)).toBeVisible();
    await expect(record.getByRole("link", { name: "See what helps me" })).toHaveAttribute("href", "/personal/feel/patterns");
  });

  test("choosing a feeling and strength on the front door shows one action to try", async ({ page }) => {
    await page.goto("/personal/feel");
    await page.locator("label").filter({ hasText: /^Afraid$/ }).click();
    await page.locator("label").filter({ hasText: /^Strong$/ }).click();
    await expect(page.getByText("Slow breathing")).toBeVisible();
    await expect(page.getByText("When you are done: how strong is it now?")).toBeVisible();
  });

  test("the help section opens and lists helplines", async ({ page }) => {
    await page.goto("/personal/feel");
    const help = page.getByText("I need help now");
    await expect(help).toBeVisible();
    await help.click();
    await expect(page.getByText("Another country: find a helpline (opens a new tab)")).toBeVisible();
  });

  test("the exercise cards are grouped and link to their pages", async ({ page }) => {
    await page.goto("/personal/feel");
    await expect(page.getByRole("heading", { level: 2, name: "Steady yourself" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "More tools" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Stressed now.*Breathe, sort/ })).toHaveAttribute("href", "/personal/feel/stress");
    await expect(page.getByRole("link", { name: /Pause and breathe.*breathing timer/ })).toHaveAttribute("href", "/personal/feel/pause");
    await expect(page.getByRole("link", { name: /Wait ten minutes.*Park an angry/ })).toHaveAttribute("href", "/personal/feel/wait");
    await expect(page.getByRole("link", { name: /Bounce back.*When something went wrong/ })).toHaveAttribute("href", "/personal/feel/bounce-back");
    await expect(page.getByRole("link", { name: /What helps me.*Your patterns/ })).toHaveAttribute("href", "/personal/feel/patterns");
  });

  test("the Write it down link opens the emotion check-in page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel");
    await page.getByRole("link", { name: "Write it down" }).click();
    await expect(page).toHaveURL(/\/personal\/feel\/check-in/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a card opens its tool page without errors", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel");
    await page.getByRole("link", { name: /Stressed now.*Breathe, sort/ }).click();
    await expect(page).toHaveURL(/\/personal\/feel\/stress/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
