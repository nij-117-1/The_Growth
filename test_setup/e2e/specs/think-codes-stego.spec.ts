import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/codes/stego", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e317");
  });

  /** Clicks a mode tab until it reports itself selected, so a click made before hydration finishes is retried. */
  async function openTab(page: import("@playwright/test").Page, name: string) {
    const tab = page.getByRole("tab", { name, exact: true });
    await expect(async () => {
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
  }

  test("the page loads and shows its heading, back link and three modes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await expect(page.getByRole("heading", { name: "Steganography Lab", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Codebreaker", exact: true })).toHaveAttribute("href", "/think/codes");
    await expect(page.getByRole("tab", { name: "Find hidden", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Hide in text", exact: true })).toHaveAttribute("aria-selected", "false");
    await expect(page.getByRole("tab", { name: "Hide in picture", exact: true })).toHaveAttribute("aria-selected", "false");
    await expectHealthy(page, problems);
  });

  test("first run: find mode shows a set of eight with Mark the set disabled until all are judged", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await expect(page.getByRole("heading", { name: "Find the hidden messages", exact: true })).toBeVisible();
    await expect(page.getByText("Message 1 of 8", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^#\d/ })).toHaveCount(8);
    await expect(page.getByText("0 of 8 judged", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark the set", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("judging all eight and marking the set shows a score and a review of each message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await expect(page.getByText("Message 1 of 8", { exact: true })).toBeVisible();
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Clean", exact: true }).click();
    }
    await expect(page.getByText("8 of 8 judged", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Mark the set", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /^\d+ of 8 correct$/ })).toBeVisible();
    await expect(page.locator("li").filter({ hasText: /#\d+: (Correct|Missed) \((hidden|clean)\)/ })).toHaveCount(8);
    await expect(page.getByRole("button", { name: "New set", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("hide in text: the default secret reads back from the cover text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in text");
    await expect(page.getByRole("heading", { name: "Hide a message in text", exact: true })).toBeVisible();
    await expect(page.getByLabel("Method")).toHaveValue("zero-width");
    await page.getByRole("button", { name: "Hide message", exact: true }).click();
    await expect(page.getByText("Result (looks like ordinary text)", { exact: true })).toBeVisible();
    await expect(page.getByText(/^With markers: /)).toBeVisible();
    await page.getByRole("button", { name: "Check it reads back", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Found it: the secret reads back correctly." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("hide in text: switching to whitespace swaps in a 12-line cover and the secret still reads back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in text");
    await page.getByLabel("Method").selectOption("whitespace");
    await expect(page.getByLabel("Cover text (what people see)")).toHaveValue(/Reminder 12: check your bay/);
    await page.getByLabel("Secret (short, plain letters)").fill("HI");
    await page.getByRole("button", { name: "Hide message", exact: true }).click();
    await expect(page.getByText("Result (looks like ordinary text)", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Check it reads back", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Found it: the secret reads back correctly." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("hide in text: an empty secret keeps Hide message disabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in text");
    await page.getByLabel("Secret (short, plain letters)").fill("   ");
    await expect(page.getByRole("button", { name: "Hide message", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("hide in picture: a PNG cover is offered for download and the secret can be read back from that file", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in picture");
    await expect(page.getByRole("heading", { name: "Hide a message in a picture", exact: true })).toBeVisible();
    await page.getByLabel("Secret", { exact: true }).fill("MEET AT DAWN");
    await page.getByRole("button", { name: "Hide in a new picture", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Hidden. Save it as PNG." })).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download cover.png", exact: true }).click();
    const file = await download;
    const path = await file.path();
    expect(path, "the download should produce a file").toBeTruthy();
    await page.getByLabel("Check a PNG for a hidden message").setInputFiles(path as string);
    await expect(page.getByRole("status").filter({ hasText: "Found a hidden message: MEET AT DAWN" })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
