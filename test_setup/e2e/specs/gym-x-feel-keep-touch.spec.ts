import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/feel-keep-touch", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e114");
  });

  test("the page loads and shows its heading and task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/feel-keep-touch");
    await expect(page.getByRole("heading", { level: 1, name: "Keep in touch" })).toBeVisible();
    await expect(page.getByRole("link", { name: /← Feel/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task shows a different ready-made task", async ({ page }) => {
    await page.goto("/gym/x/feel-keep-touch");
    const task = page.getByRole("region", { name: "Your task" });
    const first = await task.locator("p").first().innerText();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(first);
  });

  test("AI controls are shown, but not used in this test", async ({ page }) => {
    await page.goto("/gym/x/feel-keep-touch");
    // Not clicked: these send text to the AI model.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expect(page.getByText("This can be personal.", { exact: false })).toBeVisible();
  });

  test("Save only keeps an invented attempt and lists it in past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/feel-keep-touch");
    const save = page.getByRole("button", { name: "Save only" });
    await expect(save).toBeDisabled();

    const stamp = Date.now().toString();
    const text = `Hi Mara, I was thinking of you ${stamp}.`;
    await page.getByLabel("Your attempt").fill(text);
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByRole("status")).toHaveText("Saved.");
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.locator("details", { hasText: stamp })).toBeVisible();
    await aside.locator("details", { hasText: stamp }).locator("summary").click();
    await expect(aside.locator("details", { hasText: stamp }).locator("p.whitespace-pre-wrap", { hasText: text })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Delete asks for a second tap before removing a past attempt", async ({ page }) => {
    await page.goto("/gym/x/feel-keep-touch");
    const stamp = Date.now().toString();
    const text = `Quick note to Tomas about the trip ${stamp}.`;
    await page.getByLabel("Your attempt").fill(text);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details", { hasText: stamp });
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();

    await entry.getByRole("button", { name: "Delete" }).click();
    await expect(entry.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(aside.locator("details", { hasText: stamp })).toHaveCount(0);
  });
});
