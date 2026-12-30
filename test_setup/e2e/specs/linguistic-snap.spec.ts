import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A 1x1 white PNG, invented test image. Nothing real is uploaded.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("/linguistic/snap", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e221");
  });

  test("the page loads and shows its heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByRole("heading", { name: "Snap and Learn", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(
      page.getByText("Photograph a sign, menu, label or bill. See what each line says, how to read it, and what to do.", { exact: false }).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form offers Take photo and Choose file, and Explain photo stays disabled until a photo is chosen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByLabel("Take photo")).toBeAttached({ timeout: 20_000 });
    await expect(page.getByLabel("Choose file")).toBeAttached();
    // Not clicked: the button sends the photo and language pair to an AI model.
    await expect(page.getByRole("button", { name: "Explain photo", exact: true })).toBeDisabled();
    await expect(
      page.getByText("The photo and your language pair are sent to an AI model.", { exact: false }).first(),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state explains where the photo's text will appear and shows an example", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByText("Your photo's text will appear here", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Try a station sign, a lunch menu or a label on a bottle.", { exact: false })).toBeVisible();
    await expect(page.getByText("Example only, not from your photo: a station sign", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("until the form is ready, a line says which step is missing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByText(/^Next: (choose a language pair|take a photo or choose one)\.$/).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("choosing a picture shows a preview of it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByLabel("Choose file")).toBeAttached({ timeout: 20_000 });
    await page.getByLabel("Choose file").setInputFiles({
      name: "invented-sign.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
    await expect(page.getByRole("img", { name: "The photo you chose" })).toBeVisible({ timeout: 20_000 });
    // Still not clicked. The button needs a chosen language pair as well as a photo.
    await expect(page.getByRole("button", { name: "Explain photo", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("choosing a file that is not a picture shows a clear error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/snap");
    await expect(page.getByLabel("Choose file")).toBeAttached({ timeout: 20_000 });
    await page.getByLabel("Choose file").setInputFiles({
      name: "invented-notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Invented text, not a photo."),
    });
    await expect(
      page.getByRole("alert").filter({ hasText: "This file could not be opened. Use a JPEG, PNG or WEBP image." }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("img", { name: "The photo you chose" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
