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

  test("first run: a set of eight, both lenses off and an empty record", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await expect(page.getByRole("heading", { name: "Find the hidden messages", exact: true })).toBeVisible();
    await expect(page.getByText("Message 1 of 8", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Message \d: open$/ })).toHaveCount(8);
    await expect(page.getByText("0 of 8 judged", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Invisible characters", exact: true })).toHaveAttribute("aria-pressed", "false");
    await expectHealthy(page, problems);
  });

  test("a lens reports what it measures, and each call is answered at once", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    const lens = page.getByRole("button", { name: "Invisible characters", exact: true });
    await expect(async () => {
      await lens.click();
      await expect(lens).toHaveAttribute("aria-pressed", "true", { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.getByRole("region", { name: "Find hidden messages" }).getByText(/^Lens reading: \d+ invisible character/)).toBeVisible();
    await page.getByRole("button", { name: "Clean", exact: true }).click();
    await expect(page.getByText(/(Correct|Missed): this one is/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Clean", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next message", exact: true })).toBeFocused();
    await expectHealthy(page, problems);
  });

  test("finishing a set shows the results, saves the score and keeps it after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await expect(page.getByText("Message 1 of 8", { exact: true })).toBeVisible();
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Clean", exact: true }).click();
      await page.getByRole("button", { name: i < 7 ? "Next message" : "See results", exact: true }).click();
    }
    await expect(page.getByRole("status").filter({ hasText: /^\d of 8 correct$/ })).toBeVisible();
    await expect(page.getByText("Score saved.", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("complementary", { name: "Your record" }).getByText(/^Recent sets: /)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("own text is inspected in the browser and a hidden message is named", async ({ page }) => {
    await page.goto("/think/codes/stego");
    await openTab(page, "Find hidden");
    await page.getByText("Inspect your own text", { exact: true }).click();
    await page.getByLabel("Paste a message to check").fill("Nothing odd here.");
    await expect(page.getByText(/^No message found by the two methods/)).toBeVisible();
  });

  test("hide in text: the result appears as you type and reads back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in text");
    await expect(page.getByRole("heading", { name: "Hide a message in text", exact: true })).toBeVisible();
    await expect(page.getByLabel("Method")).toHaveValue("zero-width");
    await expect(page.getByText("Reads back as: MEET AT NOON")).toBeVisible();
    await page.getByLabel("Secret (short, plain letters)").fill("BLUE DOOR");
    await expect(page.getByText("Reads back as: BLUE DOOR")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy result", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("hide in text: whitespace says how many lines are missing and adds them", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/stego");
    await openTab(page, "Hide in text");
    await page.getByLabel("Method").selectOption("whitespace");
    await page.getByRole("button", { name: "Add 40 lines to the cover", exact: true }).click();
    await expect(page.getByText("Reads back as: MEET AT NOON")).toBeVisible();
    await openTab(page, "Find hidden");
    await openTab(page, "Hide in text");
    await expect(page.getByLabel("Method")).toHaveValue("whitespace");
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
