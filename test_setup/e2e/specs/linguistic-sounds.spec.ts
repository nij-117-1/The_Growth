import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The Sounds and Script tool needs a language pair. This account starts with none, so the first
// test chooses Japanese (English to Japanese). Its letters and drills are built in, so no AI call
// is needed. Later tests reuse the saved pair. The AI "Add examples and tips" and "Build my chart"
// buttons are only checked for visibility and state, never clicked.
async function ensurePair(page: Page) {
  await page.goto("/linguistic/sounds");
  const prompt = page.getByText("Choose a language pair before using this tool.");
  if (await prompt.isVisible()) {
    await page.getByRole("link", { name: "Choose a pair" }).click();
    await expect(page.getByRole("heading", { name: "Learn a language by using it" })).toBeVisible();
    await page.getByRole("combobox", { name: "I am learning" }).click();
    await page.getByRole("option", { name: "Japanese" }).click();
    await page.getByRole("button", { name: "Start learning" }).click();
    await expect(page.getByRole("combobox", { name: "I am learning" })).toHaveCount(0, { timeout: 20_000 });
    await page.goto("/linguistic/sounds");
  }
  await expect(page.getByRole("group", { name: "View" })).toBeVisible();
}

test.describe("/linguistic/sounds", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e222");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/sounds");
    await expect(page.getByRole("heading", { name: "Sounds and Script", level: 1 })).toBeVisible();
    await expect(page.getByText("Learn a few letters at a time, hear them, and check yourself.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("asks for a language pair, and the pair setup can be saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/sounds");
    if (await page.getByText("Choose a language pair before using this tool.").isVisible()) {
      await expect(page.getByRole("group", { name: "View" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Build my chart" })).toHaveCount(0);
    }
    await ensurePair(page);
    await expect(page.getByRole("group", { name: "View" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Letters tab shows the Hiragana chart with the sound of each letter", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePair(page);
    await expect(page.getByRole("group", { name: "View" }).getByRole("button", { name: "Letters", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("group", { name: "Script" }).getByRole("button", { name: "Hiragana" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("あ", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("a", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("switching to Katakana shows the katakana letters", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePair(page);
    await page.getByRole("group", { name: "Script" }).getByRole("button", { name: "Katakana" }).click();
    await expect(page.getByRole("group", { name: "Script" }).getByRole("button", { name: "Katakana" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("ア", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Easy to confuse lists the look-alike pairs", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePair(page);
    await page.getByRole("group", { name: "View" }).getByRole("button", { name: "Easy to confuse" }).click();
    await expect(page.getByRole("group", { name: "View" }).getByRole("button", { name: "Easy to confuse" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("ぬ", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("め", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Practise starts a round and gives feedback after an answer", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePair(page);
    await page.getByRole("group", { name: "View" }).getByRole("button", { name: "Practise" }).click();
    await expect(page.getByRole("group", { name: "Groups to practise" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Drill type" }).getByRole("button", { name: "See it, give the reading" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText(/^Question 1 of \d+$/)).toBeVisible();
    // Pick the first reading offered (a romanised sound), then check the on-screen feedback.
    await page.getByRole("button", { name: /^(a|i|u|e|o|ka|ki|ku|ke|ko|sa|shi|su|se|so|ta|chi|tsu|te|to|na|ni|nu|ne|no|ha|hi|fu|he|ho|ma|mi|mu|me|mo|ya|yu|yo|ra|ri|ru|re|ro|wa|wo|n)$/ }).first().click();
    const status = page.getByRole("status").filter({ hasText: /Right\.|Not quite\./ });
    await expect(status).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(/^Question 2 of \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the next group card opens a check of that group and starts a round", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePair(page);
    const next = page.getByRole("region", { name: "Your next group" });
    await expect(next).toBeVisible();
    await expect(next.getByText(/^Next · \d+ of \d+ groups learned$/)).toBeVisible();
    await next.getByRole("button", { name: /^Check these \d+ letters$/ }).click();
    await expect(page.getByRole("group", { name: "View" }).getByRole("button", { name: "Practise" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("group", { name: "Groups to practise" }).getByRole("button", { name: "あ い う え お" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText(/^Question 1 of \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the AI actions are shown but not run", async ({ page }) => {
    await ensurePair(page);
    const addTips = page.getByRole("button", { name: "Add examples and tips" });
    await expect(addTips).toBeVisible();
    await expect(addTips).toBeEnabled();
    await expect(page.getByText("The letters and readings are built in. AI can add how to say each one, example words and tips.")).toBeVisible();
  });
});
