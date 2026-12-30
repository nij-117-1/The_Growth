import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A 1x1 PNG generated in code, so no real photo is needed. Fake data only.
const FAKE_IMAGE = {
  name: "fake-market-scene.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
};

test.describe("/think/observation-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e327");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await expect(page.getByRole("heading", { name: "Observation Trainer", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of exercise sessions with New session enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await expect(page.getByRole("heading", { name: "Your exercise sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session shows the image picker with its choices", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();

    await expect(page.getByLabel("Image to observe")).toBeAttached({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Give me a random scene" })).toBeEnabled();
    await expect(page.getByText("Search the web for an image", { exact: true })).toBeVisible();
    const modes = page.getByRole("group", { name: "Training mode" });
    await expect(modes.getByRole("button", { name: "Score my report" })).toHaveAttribute("aria-pressed", "true");
    await expect(modes.getByRole("button", { name: "Coach chat" })).toHaveAttribute("aria-pressed", "false");
    await expectHealthy(page, problems);
  });

  test("the web image search asks for at least two characters before it can search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByText("Search the web for an image", { exact: true }).click();

    const search = page.getByRole("button", { name: "Search", exact: true });
    const box = page.getByLabel("Search for an image");
    await expect(search).toBeDisabled();
    await box.fill("a");
    await expect(search).toBeDisabled();
    // No search is sent: the button stays off until two characters are typed, and we stop here.
    await expectHealthy(page, problems);
  });

  test("uploading an image shows it with the look-time and report controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByLabel("Image to observe").setInputFiles(FAKE_IMAGE);

    await expect(page.getByRole("img", { name: "Image to observe" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(FAKE_IMAGE.name, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Change image" })).toBeEnabled();

    const lookTime = page.getByRole("group", { name: "Look time" });
    await expect(lookTime.getByRole("button", { name: "Keep visible" })).toHaveAttribute("aria-pressed", "true");
    await expect(lookTime.getByRole("button", { name: "30s" })).toBeEnabled();
    await expect(page.getByLabel("What did you notice?")).toBeEditable();
    await expectHealthy(page, problems);
  });

  test("a timed look covers the image until the learner starts looking", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByLabel("Image to observe").setInputFiles(FAKE_IMAGE);
    await expect(page.getByRole("img", { name: "Image to observe" })).toBeVisible({ timeout: 20_000 });

    await page.getByRole("group", { name: "Look time" }).getByRole("button", { name: "15s" }).click();
    await expect(page.getByText("The image is covered. You will see it for 15 seconds, then write from memory.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start looking" })).toBeEnabled();
    await expect(page.getByRole("img", { name: "Image to observe" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a report with no observations is not sent and asks for one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByLabel("Image to observe").setInputFiles(FAKE_IMAGE);
    await expect(page.getByRole("img", { name: "Image to observe" })).toBeVisible({ timeout: 20_000 });

    // Local check only: the empty report stops before any AI model is called.
    await page.locator("form").getByRole("button", { name: "Score my report", exact: true }).click();
    await expect(page.getByText("Write at least one thing you noticed.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Coach chat shows its hint and the start button, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByRole("group", { name: "Training mode" }).getByRole("button", { name: "Coach chat" }).click();

    await expect(page.getByText("Send what you see a bit at a time. The coach gives hints without giving the answers away.")).toBeVisible();
    // Not clicked: "Start coaching chat" sends the image to an AI model.
    await expect(page.getByRole("button", { name: "Start coaching chat" })).toBeEnabled();
    await expect(page.getByLabel("What did you notice?")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a scan lens starts a note line and ticks once something is written", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByLabel("Image to observe").setInputFiles(FAKE_IMAGE);

    const lenses = page.getByRole("group", { name: "Scan lenses" });
    await lenses.getByRole("button", { name: "People" }).click();
    const notes = page.getByLabel("What did you notice?");
    await expect(notes).toHaveValue("People: ");
    await expect(notes).toBeFocused();
    await page.keyboard.type("one person");
    await expect(lenses.getByRole("button", { name: "People (noted)" })).toBeVisible();
    await expect(page.getByText("1 note · 1 of 6 lenses used")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the round settings are folded into one row that opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/observation-trainer");
    await page.getByRole("button", { name: "New session" }).first().click();

    await page.getByText("Training for: Everyday awareness").click();
    await page.getByRole("button", { name: "Safety inspection" }).click();
    await expect(page.getByText("Training for: Safety inspection")).toBeVisible();
    await expect(page.getByLabel("Focus on (optional)")).toBeEditable();
    await expectHealthy(page, problems);
  });
});
